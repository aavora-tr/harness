import type { EventSource, IntegrationId } from '@harness/protocol';
import type { Daemon } from '../core.js';
import { Backoff, RateLimited, type Poller, type PolledEvent } from './base.js';
import { DemoBetterStackPoller, DemoSentryPoller, DemoMeticulousPoller } from './demo.js';
import { BetterStackPoller, SentryPoller, MeticulousPoller, SENTRY_API_DEFAULT } from './real.js';

export const POLL_INTERVAL_MS = 60_000;

export type IncidentHandler = (incident: PolledEvent) => void | Promise<void>;

/**
 * Runs every connected poller on its own timer, each with its own cursor and
 * backoff. Nothing is polled for a connector that is disconnected or skipped.
 */
export class PollerRunner {
  private readonly timers = new Map<EventSource, NodeJS.Timeout>();
  private readonly backoffs = new Map<EventSource, Backoff>();
  private readonly seen = new Map<EventSource, Set<string>>();
  private onIncident: IncidentHandler | null = null;
  private stopped = true;

  constructor(
    private readonly d: Daemon,
    private readonly intervalMs = POLL_INTERVAL_MS,
  ) {}

  setIncidentHandler(h: IncidentHandler): void { this.onIncident = h; }

  /** The demo Better Stack poller, so a simulated incident can be injected. */
  private demoBetterStack = new DemoBetterStackPoller();

  injectDemoIncident(e: PolledEvent): void { this.demoBetterStack.inject(e); }

  /** The connector's non-secret settings, as the integrations manager stores them. */
  private fieldsFor(id: IntegrationId): Record<string, string> {
    try {
      return JSON.parse(this.d.store.get(`integration.${id}.fields`) ?? '{}') as Record<string, string>;
    } catch {
      return {};
    }
  }

  private pollerFor(id: IntegrationId): Poller | null {
    const row = this.d.store.getIntegrationRow(id);
    const status = row?.status;
    if (status !== 'connected' && status !== 'demo') return null;
    const demo = status === 'demo';
    const token = () => this.d.secrets.get(`integration.${id}`);

    switch (id) {
      case 'betterstack':
        // The integration row's `org` holds the team id (`t123`) that the
        // token test saw, so a global token polls one team rather than all.
        return demo
          ? this.demoBetterStack
          : new BetterStackPoller(token, async () => row?.org ?? null);
      case 'sentry':
        // The region API base was discovered when the token was tested; an
        // organization in the EU is not reachable on the US host.
        return demo
          ? new DemoSentryPoller()
          : new SentryPoller(token, () => row?.org ?? null, () => this.fieldsFor(id).apiBase ?? SENTRY_API_DEFAULT);
      case 'meticulous':
        // The integration row's `org` holds the `organization/project` slug
        // that `agent/whoami` reported when the token was tested.
        return demo
          ? new DemoMeticulousPoller()
          : new MeticulousPoller(token, async () => row?.org ?? null);
      default:
        return null;
    }
  }

  start(): void {
    this.stopped = false;
    for (const id of ['betterstack', 'sentry', 'meticulous'] as IntegrationId[]) {
      this.schedule(id, 0);
    }
  }

  stop(): void {
    this.stopped = true;
    for (const t of this.timers.values()) clearTimeout(t);
    this.timers.clear();
  }

  /** Poll everything once, now. Used by tests and by "refresh" in the UI. */
  async pollOnce(): Promise<number> {
    let total = 0;
    for (const id of ['betterstack', 'sentry', 'meticulous'] as IntegrationId[]) {
      total += await this.runOne(id);
    }
    return total;
  }

  private schedule(id: IntegrationId, delay: number): void {
    if (this.stopped) return;
    const source = id as EventSource;
    const existing = this.timers.get(source);
    if (existing) clearTimeout(existing);
    const t = setTimeout(() => {
      void this.runOne(id).then((_, ) => {
        const backoff = this.backoffs.get(source) ?? new Backoff(this.intervalMs);
        this.schedule(id, backoff.attempts === 0 ? this.intervalMs : backoff.fail());
      });
    }, delay);
    t.unref();
    this.timers.set(source, t);
  }

  private async runOne(id: IntegrationId): Promise<number> {
    const source = id as EventSource;
    const poller = this.pollerFor(id);
    if (!poller) return 0;

    const backoff = this.backoffs.get(source) ?? new Backoff(this.intervalMs);
    this.backoffs.set(source, backoff);

    try {
      const cursor = this.d.store.getCursor(source);
      const result = await poller.poll(cursor);
      backoff.success();
      this.d.store.setCursor(source, result.cursor);

      const seen = this.seen.get(source) ?? new Set<string>();
      this.seen.set(source, seen);

      let written = 0;
      for (const e of result.events) {
        if (seen.has(e.dedupeKey)) continue;
        seen.add(e.dedupeKey);
        const row = this.d.store.appendEvent({
          sessionId: null, source, type: e.type, severity: e.severity,
          occurredAt: e.occurredAt, url: e.url, payload: e.payload, demo: poller.demo,
        });
        if (row) this.d.bus.emit('event.appended', { event: row });
        written += 1;
        if (e.type === 'incident.created' && this.onIncident) {
          await this.onIncident({ ...e, demo: poller.demo });
        }
      }
      return written;
    } catch (err) {
      const delay = err instanceof RateLimited ? backoff.fail(err.retryAfterMs) : backoff.fail();
      this.d.log.warn(
        { source, attempts: backoff.attempts, retryInMs: delay, err: (err as Error).message },
        'poller failed',
      );
      this.d.store.appendEvent({
        sessionId: null, source: 'harness', type: 'poller.error', severity: 'warning',
        payload: { source, message: (err as Error).message, retryInMs: delay },
      });
      return 0;
    }
  }
}
