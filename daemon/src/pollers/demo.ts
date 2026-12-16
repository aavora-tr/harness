import type { EventSource } from '@harness/protocol';
import type { Poller, PollResult, PolledEvent } from './base.js';
import { demoIncidents, demoSentryIssues, demoMeticulousRuns } from '../integrations/mock/fixtures.js';

/**
 * Demo pollers replay fixtures once, then stay quiet until something asks
 * for a new incident. That keeps the timeline realistic without a firehose.
 */
export class DemoBetterStackPoller implements Poller {
  readonly source: EventSource = 'betterstack';
  readonly demo = true;
  /** Incidents injected by oncall.simulateIncident. */
  private readonly injected: PolledEvent[] = [];

  inject(e: PolledEvent): void { this.injected.push(e); }

  async poll(cursor: string | null): Promise<PollResult> {
    const taken = this.injected.splice(0, this.injected.length);
    if (cursor) return { events: taken, cursor };
    const events = demoIncidents().map<PolledEvent>((i) => ({
      type: 'incident.created',
      severity: i.severity,
      occurredAt: i.startedAt,
      url: i.url,
      payload: { ...i },
      dedupeKey: i.id,
    }));
    return { events: [...events, ...taken], cursor: String(Date.now()) };
  }
}

export class DemoSentryPoller implements Poller {
  readonly source: EventSource = 'sentry';
  readonly demo = true;
  async poll(cursor: string | null): Promise<PollResult> {
    if (cursor) return { events: [], cursor };
    return {
      events: demoSentryIssues().map<PolledEvent>((i) => ({
        type: 'issue.seen',
        severity: i.level === 'error' ? 'critical' : 'warning',
        occurredAt: i.lastSeen,
        url: i.url,
        payload: { ...i },
        dedupeKey: i.id,
      })),
      cursor: String(Date.now()),
    };
  }
}

export class DemoMeticulousPoller implements Poller {
  readonly source: EventSource = 'meticulous';
  readonly demo = true;
  async poll(cursor: string | null): Promise<PollResult> {
    if (cursor) return { events: [], cursor };
    return {
      events: demoMeticulousRuns().map<PolledEvent>((r) => ({
        type: 'testrun.finished',
        severity: r.status === 'failed' ? 'warning' : 'info',
        occurredAt: r.createdAt,
        url: r.url,
        payload: { ...r },
        dedupeKey: r.id,
      })),
      cursor: String(Date.now()),
    };
  }
}
