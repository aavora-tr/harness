import { describe, it, expect, afterEach } from 'vitest';
import { createServer, type Server } from 'node:http';
import { AddressInfo } from 'node:net';
import { SentryPoller, SENTRY_API_DEFAULT, SENTRY_SEVERITY, sentryApiBase } from './real.js';

/**
 * The Sentry endpoint, parameters, auth header and response shape were read
 * from Sentry's published OpenAPI description (getsentry/sentry-api-schema,
 * openapi-derefed.json), not guessed. These tests pin what this code puts on
 * the wire against a stub that answers in the documented shape.
 *
 * What this cannot prove: that sentry.io behaves as its own schema says. That
 * needs a real token.
 */

let server: Server | null = null;
afterEach(() => { server?.close(); server = null; });

interface Captured { path: string; authorization: string | undefined }

async function stub(body: unknown, status = 200): Promise<{ base: string; seen: Captured[] }> {
  const seen: Captured[] = [];
  server = createServer((req, res) => {
    seen.push({ path: req.url ?? '', authorization: req.headers.authorization });
    res.writeHead(status, { 'content-type': 'application/json' });
    res.end(JSON.stringify(body));
  });
  await new Promise<void>((r) => server!.listen(0, '127.0.0.1', r));
  const { port } = server!.address() as AddressInfo;
  // The poller is given its API base, so no fetch patching is needed: the
  // real path is exactly what the stub records.
  return { base: `http://127.0.0.1:${port}/api/0/`, seen };
}

/** An issue in the shape the 200 schema describes. */
const issue = (over: Record<string, unknown> = {}) => ({
  id: '1234567890',
  shortId: 'ACME-7F',
  title: 'TypeError: cannot read properties of null',
  culprit: 'src/billing/resolvePlan',
  permalink: 'https://acme.sentry.io/issues/1234567890/',
  level: 'error',
  status: 'unresolved',
  // A string in the schema, not a number.
  count: '412',
  userCount: 37,
  firstSeen: '2026-12-01T09:00:00.000Z',
  lastSeen: '2026-12-01T10:00:00.000Z',
  project: { id: '9', slug: 'api', name: 'API' },
  ...over,
});

const poll = (base: string, cursor: string | null, org: string | null = 'acme') =>
  new SentryPoller(async () => 'sntrys_token', () => org, () => base).poll(cursor);

describe('the Sentry poller', () => {
  it('calls the documented path with a Bearer token', async () => {
    const { base, seen } = await stub([]);
    await poll(base, null);
    expect(seen).toHaveLength(1);
    expect(seen[0]!.path.split('?')[0]).toBe('/api/0/organizations/acme/issues/');
    // The schema's security scheme is http/bearer.
    expect(seen[0]!.authorization).toBe('Bearer sntrys_token');
  });

  it('sends the documented query, sort and limit', async () => {
    const { base, seen } = await stub([]);
    await poll(base, null);
    const q = new URLSearchParams(seen[0]!.path.split('?')[1]);
    expect(q.get('query')).toBe('is:unresolved');
    // `date` is last seen, which is what the cursor compares against.
    expect(q.get('sort')).toBe('date');
    // The documented maximum is 100; more would be silently clamped.
    expect(Number(q.get('limit'))).toBeLessThanOrEqual(100);
    expect(q.get('statsPeriod')).toMatch(/^\d+[smhdw]$/);
  });

  it('escapes an organization slug rather than pasting it into the path', async () => {
    const { base, seen } = await stub([]);
    await poll(base, null, 'acme/evil');
    expect(seen[0]!.path.split('?')[0]).toBe('/api/0/organizations/acme%2Fevil/issues/');
  });

  it('uses the region API base it is given, not a hard-coded host', async () => {
    const { base, seen } = await stub([]);
    // The default is only a starting point; an EU organization is not on it.
    expect(SENTRY_API_DEFAULT).toBe('https://sentry.io/api/0/');
    await poll(base, null);
    expect(seen).toHaveLength(1);
  });

  it('reads the fields the documented response carries', async () => {
    const { base } = await stub([issue()]);
    const out = await poll(base, null);
    expect(out.events).toHaveLength(1);
    const e = out.events[0]!;
    expect(e.type).toBe('issue.seen');
    expect(e.severity).toBe('critical');
    expect(e.occurredAt).toBe(Date.parse('2026-12-01T10:00:00.000Z'));
    expect(e.url).toBe('https://acme.sentry.io/issues/1234567890/');
    expect(e.payload).toMatchObject({
      id: '1234567890', shortId: 'ACME-7F', culprit: 'src/billing/resolvePlan',
      level: 'error', count: 412, userCount: 37, project: 'api',
    });
    // `count` arrives as a string; a caller summing payloads must get a number.
    expect(typeof e.payload.count).toBe('number');
  });

  it('maps the seven documented levels to a severity', async () => {
    expect(SENTRY_SEVERITY).toMatchObject({
      fatal: 'critical', error: 'critical',
      warning: 'warning', unknown: 'warning',
      info: 'info', debug: 'info', sample: 'info',
    });
    const { base } = await stub([
      issue({ id: 'a', level: 'fatal' }),
      issue({ id: 'b', level: 'warning' }),
      issue({ id: 'c', level: 'info' }),
      issue({ id: 'd', level: 'debug' }),
      issue({ id: 'e', level: 'something-new' }),
    ]);
    const out = await poll(base, null);
    expect(out.events.map((e) => e.severity))
      .toEqual(['critical', 'warning', 'info', 'info', 'warning']);
  });

  it('only reports issues seen since the cursor', async () => {
    const cursor = Date.parse('2026-12-01T10:00:00.000Z');
    const { base } = await stub([
      issue({ id: 'before', lastSeen: '2026-12-01T09:59:59.000Z' }),
      issue({ id: 'at', lastSeen: '2026-12-01T10:00:00.000Z' }),
      issue({ id: 'after', lastSeen: '2026-12-01T10:00:01.000Z' }),
    ]);
    const out = await poll(base, String(cursor));
    expect(out.events.map((e) => e.payload.id)).toEqual(['after']);
  });

  it('re-reports an issue that is still happening, under a new dedupe key', async () => {
    const { base } = await stub([issue({ lastSeen: '2026-12-01T11:00:00.000Z' })]);
    const out = await poll(base, null);
    // Keyed on id and lastSeen together, so a recurrence is new work.
    expect(out.events[0]!.dedupeKey).toBe('1234567890:2026-12-01T11:00:00.000Z');
  });

  it('makes no request without a token or without an organization', async () => {
    const { base, seen } = await stub([]);
    expect(await new SentryPoller(async () => null, () => 'acme', () => base).poll('7'))
      .toEqual({ events: [], cursor: '7' });
    expect(await new SentryPoller(async () => 'tok', () => null, () => base).poll('7'))
      .toEqual({ events: [], cursor: '7' });
    expect(seen).toHaveLength(0);
  });

  it('turns an organization region URL into an API base', () => {
    expect(sentryApiBase('https://de.sentry.io')).toBe('https://de.sentry.io/api/0/');
    expect(sentryApiBase('https://us.sentry.io/some/path')).toBe('https://us.sentry.io/api/0/');
    expect(sentryApiBase(null)).toBeNull();
    expect(sentryApiBase('not a url')).toBeNull();
  });
});
