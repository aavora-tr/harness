import type { EventSource } from '@harness/protocol';
import { RateLimited, parseRetryAfter, type Poller, type PollResult, type PolledEvent } from './base.js';

async function get(url: string, token: string): Promise<unknown> {
  const res = await fetch(url, {
    headers: { authorization: `Bearer ${token}`, accept: 'application/json' },
    signal: AbortSignal.timeout(20_000),
  });
  if (res.status === 429) {
    throw new RateLimited(parseRetryAfter(res.headers.get('retry-after')) ?? 60_000);
  }
  if (!res.ok) throw new Error(`${url} -> ${res.status} ${res.statusText}`);
  return await res.json();
}

/** Better Stack incidents since the cursor timestamp. */
export class BetterStackPoller implements Poller {
  readonly source: EventSource = 'betterstack';
  readonly demo = false;
  constructor(private readonly getToken: () => Promise<string | null>) {}

  async poll(cursor: string | null): Promise<PollResult> {
    const token = await this.getToken();
    if (!token) return { events: [], cursor: cursor ?? '' };
    const since = cursor ? new Date(Number(cursor)).toISOString() : undefined;
    const url = new URL('https://uptime.betterstack.com/api/v2/incidents');
    url.searchParams.set('per_page', '50');
    if (since) url.searchParams.set('from', since);

    const body = await get(url.toString(), token) as {
      data?: { id: string; attributes?: Record<string, unknown> }[];
    };
    const events = (body.data ?? []).map<PolledEvent>((i) => {
      const a = i.attributes ?? {};
      const started = Date.parse(String(a.started_at ?? '')) || Date.now();
      return {
        type: 'incident.created',
        severity: 'critical',
        occurredAt: started,
        url: typeof a.url === 'string' ? a.url : null,
        payload: {
          id: i.id,
          monitorId: String(a.monitor_id ?? ''),
          monitorName: String(a.name ?? 'unknown monitor'),
          cause: String(a.cause ?? ''),
          startedAt: started,
        },
        dedupeKey: i.id,
      };
    });
    return { events, cursor: String(Date.now()) };
  }
}

export class SentryPoller implements Poller {
  readonly source: EventSource = 'sentry';
  readonly demo = false;
  constructor(
    private readonly getToken: () => Promise<string | null>,
    private readonly getOrg: () => string | null,
  ) {}

  async poll(cursor: string | null): Promise<PollResult> {
    const token = await this.getToken();
    const org = this.getOrg();
    if (!token || !org) return { events: [], cursor: cursor ?? '' };
    const body = await get(
      `https://sentry.io/api/0/organizations/${org}/issues/?statsPeriod=1h&query=is:unresolved`,
      token,
    ) as { id: string; title?: string; shortId?: string; level?: string; count?: string;
           firstSeen?: string; lastSeen?: string; permalink?: string; culprit?: string }[];

    const since = cursor ? Number(cursor) : 0;
    const events = body
      .filter((i) => (Date.parse(i.lastSeen ?? '') || 0) > since)
      .map<PolledEvent>((i) => ({
        type: 'issue.seen',
        severity: i.level === 'error' || i.level === 'fatal' ? 'critical' : 'warning',
        occurredAt: Date.parse(i.lastSeen ?? '') || Date.now(),
        url: i.permalink ?? null,
        payload: {
          id: i.id, shortId: i.shortId, title: i.title, culprit: i.culprit,
          count: Number(i.count ?? 0), firstSeen: Date.parse(i.firstSeen ?? '') || null,
        },
        dedupeKey: `${i.id}:${i.lastSeen}`,
      }));
    return { events, cursor: String(Date.now()) };
  }
}

export class MeticulousPoller implements Poller {
  readonly source: EventSource = 'meticulous';
  readonly demo = false;
  constructor(private readonly getToken: () => Promise<string | null>) {}

  async poll(cursor: string | null): Promise<PollResult> {
    const token = await this.getToken();
    if (!token) return { events: [], cursor: cursor ?? '' };
    const body = await get('https://app.meticulous.ai/api/v1/test-runs', token) as
      { id: string; status?: string; createdAt?: string; url?: string; branch?: string }[];
    const since = cursor ? Number(cursor) : 0;
    const events = (Array.isArray(body) ? body : [])
      .filter((r) => (Date.parse(r.createdAt ?? '') || 0) > since)
      .map<PolledEvent>((r) => ({
        type: 'testrun.finished',
        severity: r.status === 'failed' ? 'warning' : 'info',
        occurredAt: Date.parse(r.createdAt ?? '') || Date.now(),
        url: r.url ?? null,
        payload: { id: r.id, status: r.status, branch: r.branch },
        dedupeKey: r.id,
      }));
    return { events, cursor: String(Date.now()) };
  }
}
