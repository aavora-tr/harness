import { describe, it, expect, afterEach } from 'vitest';
import { createServer, type Server } from 'node:http';
import { AddressInfo } from 'node:net';
import { BetterStackPoller, BETTERSTACK_API, BETTERSTACK_SEVERITY, utcDay } from './real.js';

/**
 * The Better Stack endpoint, parameters, auth header and response shape were
 * read out of the vendor's published OpenAPI document
 * (https://betterstack.com/openapi/latest/incidents.json) and its reference
 * page, not guessed. These tests pin what this code puts on the wire against a
 * stub that answers in the documented shape, so a regression shows up here
 * rather than against a live account nobody has.
 *
 * What this cannot prove: that Better Stack behaves as its own OpenAPI
 * document says. That needs a real token. Rate-limit behaviour in particular
 * is undocumented for this endpoint — see docs/decisions.md.
 */

let server: Server | null = null;
afterEach(() => { server?.close(); server = null; });

interface Captured { path: string; authorization: string | undefined }

/** A stub Better Stack that records the request and answers with `body`. */
async function stub(body: unknown, status = 200): Promise<{ origin: string; seen: Captured[] }> {
  const seen: Captured[] = [];
  server = createServer((req, res) => {
    seen.push({ path: req.url ?? '', authorization: req.headers.authorization });
    res.writeHead(status, { 'content-type': 'application/json' });
    res.end(JSON.stringify(body));
  });
  await new Promise<void>((r) => server!.listen(0, '127.0.0.1', r));
  const { port } = server!.address() as AddressInfo;
  // Only the host is rewritten, so the path the stub records is the real one
  // the poller asked for — a wrong version shows up here.
  return { origin: `http://127.0.0.1:${port}`, seen };
}

/** An incident in the shape the OpenAPI document's 200 example describes. */
const incident = (over: Record<string, unknown> = {}, attrs: Record<string, unknown> = {}) => ({
  id: '123456789',
  type: 'incident',
  attributes: {
    name: 'uptime homepage',
    cause: 'Status 404',
    status: 'Started',
    url: 'https://uptime.betterstack.com/',
    web_url: 'https://incidents.betterstack.com/team/t123/incidents/123456789',
    started_at: '2026-12-01T10:00:00.000Z',
    team_id: 't123',
    team_name: 'Testing team',
    ...attrs,
  },
  relationships: { monitor: { data: { id: '2', type: 'monitor' } } },
  ...over,
});

async function pollAgainst(
  origin: string, body: unknown, cursor: string | null, team: string | null = null,
) {
  const poller = new BetterStackPoller(async () => 'bs_live_token', async () => team);
  // The base URL is a module constant; the stub is reached by patching
  // fetch's target rather than the constant.
  const realFetch = globalThis.fetch;
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input).replace('https://uptime.betterstack.com', origin);
    return realFetch(url, init);
  }) as typeof fetch;
  try {
    return await poller.poll(cursor);
  } finally {
    globalThis.fetch = realFetch;
  }
}

describe('the Better Stack poller', () => {
  it('calls the documented path with a Bearer token', async () => {
    const { origin, seen } = await stub({ data: [] });
    await pollAgainst(origin, null, null);
    expect(seen).toHaveLength(1);
    // v8, not v2: /api/v2/incidents is not an endpoint this API has.
    expect(seen[0]!.path.split('?')[0]).toBe('/api/v8/incidents');
    expect(BETTERSTACK_API).toBe('https://uptime.betterstack.com/api/v8/');
    expect(seen[0]!.authorization).toBe('Bearer bs_live_token');
  });

  it('asks for the largest page the endpoint allows, newest first', async () => {
    const { origin, seen } = await stub({ data: [] });
    await pollAgainst(origin, null, null);
    const q = new URLSearchParams(seen[0]!.path.split('?')[1]);
    // The documented maximum is 50; the default of 10 would silently drop work.
    expect(q.get('per_page')).toBe('50');
    expect(q.get('sort')).toBe('-started_at');
    // No cursor yet, so no date filter, and no team unless one is configured.
    expect(q.get('from')).toBeNull();
    expect(q.get('team_id')).toBeNull();
  });

  it('sends `from` as a plain UTC day and team_id when one is known', async () => {
    const { origin, seen } = await stub({ data: [] });
    const cursor = Date.parse('2026-12-01T22:30:00.000Z');
    await pollAgainst(origin, null, String(cursor), 't123');
    const q = new URLSearchParams(seen[0]!.path.split('?')[1]);
    // An ISO datetime here is a 422: the filter is a whole day in UTC.
    expect(q.get('from')).toBe('2026-12-01');
    expect(q.get('from')).not.toContain('T');
    expect(q.get('team_id')).toBe('t123');
  });

  it('makes the exact cut client-side, since `from` is only a whole day', async () => {
    const cursor = Date.parse('2026-12-01T12:00:00.000Z');
    const { origin } = await stub({
      data: [
        incident({ id: 'before' }, { started_at: '2026-12-01T11:59:59.000Z' }),
        incident({ id: 'at' }, { started_at: '2026-12-01T12:00:00.000Z' }),
        incident({ id: 'after' }, { started_at: '2026-12-01T12:00:01.000Z' }),
      ],
    });
    const out = await pollAgainst(origin, null, String(cursor));
    expect(out.events.map((e) => e.dedupeKey)).toEqual(['after']);
  });

  it('reads the fields the documented response actually carries', async () => {
    const { origin } = await stub({ data: [incident()], pagination: { total_count: 1 } });
    const out = await pollAgainst(origin, null, null);
    expect(out.events).toHaveLength(1);
    const e = out.events[0]!;
    expect(e.type).toBe('incident.created');
    expect(e.occurredAt).toBe(Date.parse('2026-12-01T10:00:00.000Z'));
    // The incident's own page, not the address being monitored.
    expect(e.url).toBe('https://incidents.betterstack.com/team/t123/incidents/123456789');
    expect(e.payload).toMatchObject({
      id: '123456789',
      // From relationships.monitor.data.id — there is no monitor_id attribute.
      monitorId: '2',
      monitorName: 'uptime homepage',
      cause: 'Status 404',
      status: 'Started',
      monitoredUrl: 'https://uptime.betterstack.com/',
    });
  });

  it('takes the monitor from the relationship, and copes without one', async () => {
    const { origin } = await stub({
      data: [
        incident({ id: 'heartbeat-raised', relationships: { heartbeat: { data: { id: '3', type: 'heartbeat' } } } }),
        incident({ id: 'no-relationships', relationships: undefined }),
      ],
    });
    const out = await pollAgainst(origin, null, null);
    expect(out.events.map((e) => e.payload.monitorId)).toEqual(['', '']);
  });

  it('maps the five documented statuses to a severity', async () => {
    expect(BETTERSTACK_SEVERITY).toMatchObject({
      Started: 'critical',
      Acknowledged: 'warning',
      Validating: 'warning',
      Resolved: 'info',
      Unconfirmed: 'info',
    });
    const { origin } = await stub({
      data: [
        incident({ id: 'a' }, { status: 'Started' }),
        incident({ id: 'b' }, { status: 'Acknowledged' }),
        incident({ id: 'c' }, { status: 'Resolved' }),
        incident({ id: 'd' }, { status: 'Something New' }),
      ],
    });
    const out = await pollAgainst(origin, null, null);
    expect(out.events.map((e) => e.severity)).toEqual(['critical', 'warning', 'info', 'warning']);
  });

  it('makes no request without a token', async () => {
    const { origin, seen } = await stub({ data: [] });
    const poller = new BetterStackPoller(async () => null);
    const realFetch = globalThis.fetch;
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) =>
      realFetch(String(input).replace('https://uptime.betterstack.com', origin), init)) as typeof fetch;
    try {
      expect(await poller.poll('7')).toEqual({ events: [], cursor: '7' });
    } finally {
      globalThis.fetch = realFetch;
    }
    expect(seen).toHaveLength(0);
  });

  it('formats a UTC day without drifting across a timezone boundary', () => {
    expect(utcDay(Date.parse('2026-12-01T23:59:59.000Z'))).toBe('2026-12-01');
    expect(utcDay(Date.parse('2026-12-02T00:00:00.000Z'))).toBe('2026-12-02');
  });
});
