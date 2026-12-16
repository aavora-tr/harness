import { describe, it, expect, afterEach } from 'vitest';
import { createServer, type Server } from 'node:http';
import { AddressInfo } from 'node:net';
import { MeticulousPoller, testRunUrl, IN_PROGRESS_STATUSES, FAILED_STATUSES } from './real.js';

/**
 * The Meticulous endpoint, parameters and header were read out of the
 * published @alwaysmeticulous/client package, not guessed. These tests pin
 * what this code actually puts on the wire against a stub that answers in the
 * documented shape, so a regression shows up here rather than against a live
 * account nobody has.
 *
 * What this cannot prove: that app.meticulous.ai behaves as its own client
 * package says. That needs a real token.
 */

let server: Server | null = null;
afterEach(() => { server?.close(); server = null; });

interface Captured { path: string; authorization: string | undefined }

/** A stub Meticulous that records the request and answers with `body`. */
async function stub(body: unknown, status = 200): Promise<{ origin: string; seen: Captured[] }> {
  const seen: Captured[] = [];
  server = createServer((req, res) => {
    seen.push({ path: req.url ?? '', authorization: req.headers.authorization });
    res.writeHead(status, { 'content-type': 'application/json' });
    res.end(JSON.stringify(body));
  });
  await new Promise<void>((r) => server!.listen(0, '127.0.0.1', r));
  const { port } = server!.address() as AddressInfo;
  return { origin: `http://127.0.0.1:${port}/api/`, seen };
}

/** A run in the shape agent-test-runs.types.d.ts describes. */
const run = (over: Record<string, unknown> = {}) => ({
  id: 'tr_1',
  createdAt: '2026-12-01T10:00:00.000Z',
  status: 'Failure',
  commitSha: 'abc1234',
  prNumber: '42',
  diffCount: 3,
  ...over,
});

/** Points the poller at the stub by overriding the module's base URL. */
async function pollAgainst(
  origin: string, body: unknown, cursor: string | null, project: string | null = 'acme/web',
) {
  const poller = new MeticulousPoller(async () => 'met_live_token', async () => project);
  // The base URL is a module constant; the poller builds its URL from it, so
  // the stub is reached by patching fetch's target rather than the constant.
  const realFetch = globalThis.fetch;
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input).replace('https://app.meticulous.ai/api/', origin);
    return realFetch(url, init);
  }) as typeof fetch;
  try {
    return await poller.poll(cursor);
  } finally {
    globalThis.fetch = realFetch;
  }
}

describe('the Meticulous poller', () => {
  it('calls the documented path with the token sent bare', async () => {
    const { origin, seen } = await stub({ testRuns: [run()] });
    await pollAgainst(origin, null, null);

    expect(seen).toHaveLength(1);
    const [req] = seen;
    expect(req!.path).toContain('/api/agent/projects/test-runs');
    // Not `Bearer <token>`: the client package sends the token on its own.
    expect(req!.authorization).toBe('met_live_token');
  });

  it('asks for the project, a page limit and the newest run per pull request', async () => {
    const { origin, seen } = await stub({ testRuns: [] });
    await pollAgainst(origin, null, null, 'acme/web');

    const params = new URL(`http://x${seen[0]!.path}`).searchParams;
    expect(params.get('project')).toBe('acme/web');
    expect(params.get('limit')).toBe('50');
    expect(params.get('latestPerPullRequest')).toBe('true');
    expect(params.get('includeDiffCount')).toBe('true');
  });

  it('narrows by date on the server and cuts exactly on the cursor', async () => {
    const cursor = Date.parse('2026-12-01T12:00:00.000Z');
    const { origin, seen } = await stub({
      testRuns: [
        run({ id: 'older', createdAt: '2026-12-01T09:00:00.000Z' }),
        run({ id: 'newer', createdAt: '2026-12-01T18:00:00.000Z' }),
      ],
    });
    const result = await pollAgainst(origin, null, String(cursor));

    // createdSince is a date, so it only narrows the page...
    const params = new URL(`http://x${seen[0]!.path}`).searchParams;
    expect(params.get('createdSince')).toBe('2026-12-01');
    // ...and the precise cut is made here.
    expect(result.events.map((e) => e.payload.id)).toEqual(['newer']);
  });

  it('reads the documented response shape', async () => {
    const { origin } = await stub({ testRuns: [run()], notes: ['a caveat'] });
    const result = await pollAgainst(origin, null, null);

    expect(result.events).toHaveLength(1);
    const [event] = result.events;
    expect(event!.type).toBe('testrun.finished');
    expect(event!.severity).toBe('warning');
    expect(event!.dedupeKey).toBe('tr_1');
    expect(event!.occurredAt).toBe(Date.parse('2026-12-01T10:00:00.000Z'));
    expect(event!.payload).toMatchObject({
      id: 'tr_1', status: 'Failure', commitSha: 'abc1234', prNumber: '42', diffCount: 3,
    });
    expect(event!.url).toBe(
      'https://app.meticulous.ai/organizations/acme/projects/web/test-runs/tr_1');
  });

  it('says nothing about a run that has not finished', async () => {
    const { origin } = await stub({
      testRuns: [...IN_PROGRESS_STATUSES].map((status, i) =>
        run({ id: `tr_${i}`, status })),
    });
    const result = await pollAgainst(origin, null, null);
    expect(result.events).toEqual([]);
  });

  it('treats a failed, errored or aborted run as worth a warning', async () => {
    const { origin } = await stub({
      testRuns: [
        run({ id: 'ok', status: 'Success' }),
        ...[...FAILED_STATUSES].map((status, i) => run({ id: `bad_${i}`, status })),
      ],
    });
    const result = await pollAgainst(origin, null, null);
    const bySeverity = Object.fromEntries(
      result.events.map((e) => [e.payload.id, e.severity]));
    expect(bySeverity.ok).toBe('info');
    expect(Object.entries(bySeverity).filter(([k]) => k.startsWith('bad_'))
      .every(([, v]) => v === 'warning')).toBe(true);
  });

  it('does nothing without a token, rather than calling unauthenticated', async () => {
    const { origin, seen } = await stub({ testRuns: [run()] });
    const poller = new MeticulousPoller(async () => null, async () => 'acme/web');
    const realFetch = globalThis.fetch;
    globalThis.fetch = (async (i: RequestInfo | URL, init?: RequestInit) =>
      realFetch(String(i).replace('https://app.meticulous.ai/api/', origin), init)) as typeof fetch;
    try {
      const result = await poller.poll(null);
      expect(result.events).toEqual([]);
      expect(seen).toEqual([]);
    } finally {
      globalThis.fetch = realFetch;
    }
  });

  it('builds no run link when the project slug is unknown', () => {
    expect(testRunUrl(null, 'tr_1')).toBe(null);
    expect(testRunUrl('nope', 'tr_1')).toBe(null);
    expect(testRunUrl('acme/web', 'tr 1'))
      .toBe('https://app.meticulous.ai/organizations/acme/projects/web/test-runs/tr%201');
  });
});
