import type { EventSource, Severity } from '@harness/protocol';
import { RateLimited, parseRetryAfter, type Poller, type PollResult, type PolledEvent } from './base.js';

async function get(url: string, token: string): Promise<unknown> {
  return await getWithAuth(url, `Bearer ${token}`);
}

/**
 * Not every API wants `Bearer`. Meticulous sends the token bare, so the
 * authorization value is passed in whole rather than assembled here.
 */
async function getWithAuth(url: string, authorization: string): Promise<unknown> {
  const res = await fetch(url, {
    headers: { authorization, accept: 'application/json' },
    signal: AbortSignal.timeout(20_000),
  });
  if (res.status === 429) {
    throw new RateLimited(parseRetryAfter(res.headers.get('retry-after')) ?? 60_000);
  }
  if (!res.ok) throw new Error(`${url} -> ${res.status} ${res.statusText}`);
  return await res.json();
}

/**
 * Better Stack incidents since the cursor timestamp.
 *
 * Checked against the vendor's published OpenAPI document
 * (https://betterstack.com/openapi/latest/incidents.json) and
 * https://betterstack.com/docs/uptime/api/list-all-incidents.md, both read in
 * December 2026. docs/decisions.md carries the field-by-field citations.
 */
export class BetterStackPoller implements Poller {
  readonly source: EventSource = 'betterstack';
  readonly demo = false;
  constructor(
    private readonly getToken: () => Promise<string | null>,
    /** A team id such as `t123`. Only a global token needs it; a team token is already scoped. */
    private readonly getTeam: () => Promise<string | null> = async () => null,
  ) {}

  async poll(cursor: string | null): Promise<PollResult> {
    const token = await this.getToken();
    if (!token) return { events: [], cursor: cursor ?? '' };
    const since = cursor ? Number(cursor) : 0;
    const url = new URL(`${BETTERSTACK_API}incidents`);
    // 50 is the maximum this endpoint accepts; the default is 10.
    url.searchParams.set('per_page', '50');
    url.searchParams.set('sort', '-started_at');
    // `from` is a whole UTC day, not an instant — an ISO datetime is a 422.
    // It narrows the request; the exact cut against the cursor is made below.
    if (since) url.searchParams.set('from', utcDay(since));
    const team = await this.getTeam();
    if (team) url.searchParams.set('team_id', team);

    const body = await get(url.toString(), token) as BetterStackIncidentsResponse;
    const events = (body?.data ?? [])
      .filter((i) => startedAt(i) > since)
      .map<PolledEvent>((i) => {
        const a = i.attributes ?? {};
        const started = startedAt(i);
        return {
          type: 'incident.created',
          severity: BETTERSTACK_SEVERITY[a.status ?? ''] ?? 'warning',
          occurredAt: started,
          // The incident's own page, not the address that was being monitored.
          url: typeof a.web_url === 'string' ? a.web_url : null,
          payload: {
            id: i.id,
            // There is no `monitor_id` attribute: `monitor_id` is only a query
            // parameter. The monitor arrives as a JSON:API relationship, and is
            // absent when a heartbeat or an integration raised the incident.
            monitorId: i.relationships?.monitor?.data?.id ?? '',
            monitorName: String(a.name ?? 'unknown monitor'),
            cause: String(a.cause ?? ''),
            status: String(a.status ?? ''),
            startedAt: started,
            monitoredUrl: typeof a.url === 'string' ? a.url : null,
          },
          dedupeKey: i.id,
        };
      });
    // One page of at most 50, newest first; `pagination.next` is not followed.
    // A longer backlog is picked up by later polls, and dedupeKey keeps an
    // incident that is seen twice from being raised twice.
    return { events, cursor: String(Date.now()) };
  }
}

/**
 * Sentry issues seen since the cursor timestamp.
 *
 * Checked against Sentry's published OpenAPI description
 * (getsentry/sentry-api-schema, openapi-derefed.json) read in December 2026.
 * docs/decisions.md carries the field-by-field citations.
 */
export class SentryPoller implements Poller {
  readonly source: EventSource = 'sentry';
  readonly demo = false;
  constructor(
    private readonly getToken: () => Promise<string | null>,
    private readonly getOrg: () => string | null,
    /**
     * The API base for the organization's region, ending in a slash. Sentry's
     * schema gives the server as `https://{region}.sentry.io/api/0`, and an
     * organization in the EU is not reachable on the US host, so this comes
     * from `links.regionUrl` on the organization rather than being assumed.
     */
    private readonly getApiBase: () => string = () => SENTRY_API_DEFAULT,
  ) {}

  async poll(cursor: string | null): Promise<PollResult> {
    const token = await this.getToken();
    const org = this.getOrg();
    if (!token || !org) return { events: [], cursor: cursor ?? '' };

    const url = new URL(`${this.getApiBase()}organizations/${encodeURIComponent(org)}/issues/`);
    url.searchParams.set('query', 'is:unresolved');
    // `date` sorts by last seen, which is what the cursor cut below compares.
    url.searchParams.set('sort', 'date');
    // The documented maximum, and also the default; sent so a change of
    // default cannot quietly shrink a poll.
    url.searchParams.set('limit', '100');
    url.searchParams.set('statsPeriod', SENTRY_STATS_PERIOD);

    const body = await get(url.toString(), token) as SentryIssue[];
    const issues = Array.isArray(body) ? body : [];

    const since = cursor ? Number(cursor) : 0;
    const events = issues
      .filter((i) => (Date.parse(i.lastSeen ?? '') || 0) > since)
      .map<PolledEvent>((i) => ({
        type: 'issue.seen',
        severity: SENTRY_SEVERITY[i.level ?? ''] ?? 'warning',
        occurredAt: Date.parse(i.lastSeen ?? '') || Date.now(),
        url: i.permalink ?? null,
        payload: {
          id: i.id, shortId: i.shortId, title: i.title, culprit: i.culprit,
          level: i.level ?? null,
          // `count` is a string in the schema, not a number.
          count: Number(i.count ?? 0),
          userCount: typeof i.userCount === 'number' ? i.userCount : null,
          firstSeen: Date.parse(i.firstSeen ?? '') || null,
          project: i.project?.slug ?? null,
        },
        dedupeKey: `${i.id}:${i.lastSeen}`,
      }));
    // Paging is by the `Link` header's cursor, which is not followed: one poll
    // takes up to 100 issues from the last hour, and an issue still happening
    // comes back with a later `lastSeen` on the next poll anyway.
    return { events, cursor: String(Date.now()) };
  }
}

export class MeticulousPoller implements Poller {
  readonly source: EventSource = 'meticulous';
  readonly demo = false;
  constructor(
    private readonly getToken: () => Promise<string | null>,
    /** The `organization/project` slug. When absent the token's own project is used. */
    private readonly getProject: () => Promise<string | null> = async () => null,
  ) {}

  async poll(cursor: string | null): Promise<PollResult> {
    const token = await this.getToken();
    if (!token) return { events: [], cursor: cursor ?? '' };

    const since = cursor ? Number(cursor) : 0;
    const url = new URL(`${METICULOUS_API}agent/projects/test-runs`);
    url.searchParams.set('limit', '50');
    url.searchParams.set('latestPerPullRequest', 'true');
    url.searchParams.set('includeDiffCount', 'true');
    const project = await this.getProject();
    if (project) url.searchParams.set('project', project);
    // `createdSince` is a date, so it narrows the page server-side; the exact
    // cut is made below against the cursor, which is a millisecond timestamp.
    if (since) url.searchParams.set('createdSince', new Date(since).toISOString().slice(0, 10));

    const body = await meticulousGet(url.toString(), token) as MeticulousTestRunsResponse;
    const runs = Array.isArray(body?.testRuns) ? body.testRuns : [];

    const events = runs
      .filter((r) => !IN_PROGRESS_STATUSES.has(r.status))
      .filter((r) => (Date.parse(r.createdAt ?? '') || 0) > since)
      .map<PolledEvent>((r) => ({
        type: 'testrun.finished',
        severity: FAILED_STATUSES.has(r.status) ? 'warning' : 'info',
        occurredAt: Date.parse(r.createdAt ?? '') || Date.now(),
        url: testRunUrl(project, r.id),
        payload: {
          id: r.id,
          status: r.status,
          commitSha: r.commitSha,
          prNumber: r.prNumber ?? null,
          diffCount: r.diffCount ?? null,
        },
        dedupeKey: r.id,
      }));

    return { events, cursor: String(Date.now()) };
  }
}

/* ------------------------------------------------------------------ */
/* Meticulous                                                          */
/*                                                                     */
/* Taken from the published @alwaysmeticulous/client package rather    */
/* than from documentation: dist/http-request.js for the base URL,     */
/* dist/client.js for the header, dist/api/agent-test-runs.api.js for  */
/* the path and parameters, and dist/api/agent-test-runs.types.d.ts    */
/* for the response.                                                   */
/* ------------------------------------------------------------------ */

export const METICULOUS_API = 'https://app.meticulous.ai/api/';

/** A run that has not finished yet, so it is not worth reporting. */
export const IN_PROGRESS_STATUSES = new Set([
  'PreProcessing', 'Scheduled', 'Running', 'PostProcessing',
]);

/** A finished run that a person would want to look at. */
export const FAILED_STATUSES = new Set([
  'Failure', 'ExecutionError', 'Aborted',
]);

export interface MeticulousTestRun {
  id: string;
  createdAt: string;
  status: string;
  commitSha: string;
  prNumber?: string;
  baseTestRunId?: string;
  diffCount?: number;
  checkWarningCount?: number;
  checkFailureCount?: number;
  durationSeconds?: number;
}

export interface MeticulousTestRunsResponse {
  testRuns: MeticulousTestRun[];
  /** Free-text caveats the backend attaches to an otherwise normal answer. */
  notes?: string[];
}

/** Meticulous takes the token bare, with no `Bearer` prefix. */
export async function meticulousGet(url: string, token: string): Promise<unknown> {
  return await getWithAuth(url, token);
}

/** The web address of a run, for the timeline's "open" link. */
export function testRunUrl(projectSlug: string | null, testRunId: string): string | null {
  if (!projectSlug) return null;
  const [org, project] = projectSlug.split('/');
  if (!org || !project) return null;
  return `https://app.meticulous.ai/organizations/${encodeURIComponent(org)}`
    + `/projects/${encodeURIComponent(project)}/test-runs/${encodeURIComponent(testRunId)}`;
}

// --- Better Stack -----------------------------------------------------------

/**
 * The Incidents API. The OpenAPI document names `uptime.betterstack.com` as the
 * server and `incidents.betterstack.com` as an alias serving the same API; the
 * reference page uses the alias. The list endpoint is v8, not v2.
 */
export const BETTERSTACK_API = 'https://uptime.betterstack.com/api/v8/';

/**
 * `attributes.status`, one of Started, Acknowledged, Resolved, Validating or
 * Unconfirmed. Listing only ever returns confirmed incidents, so Unconfirmed is
 * here for completeness.
 */
export const BETTERSTACK_SEVERITY: Record<string, Severity | undefined> = {
  Started: 'critical',
  Acknowledged: 'warning',
  Validating: 'warning',
  Resolved: 'info',
  Unconfirmed: 'info',
};

export interface BetterStackIncident {
  id: string;
  type?: string;
  attributes?: {
    name?: string;
    cause?: string;
    status?: string;
    /** The address that was being monitored; null when no monitor raised it. */
    url?: string | null;
    /** The incident's page in Better Stack. */
    web_url?: string | null;
    /** Null while the incident is still Unconfirmed. */
    started_at?: string | null;
    [key: string]: unknown;
  };
  relationships?: {
    monitor?: { data?: { id: string; type: string } | null };
    heartbeat?: { data?: { id: string; type: string } | null };
  };
}

export interface BetterStackIncidentsResponse {
  data?: BetterStackIncident[];
  pagination?: { first?: string; last?: string; prev?: string | null; next?: string | null; total_count?: number };
}

/** `from` and `to` take a whole UTC day. An ISO datetime is rejected with 422. */
export function utcDay(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

/**
 * `started_at` is null while an incident is still being confirmed. Listing is
 * documented to return only confirmed incidents, so this should not happen;
 * if it does, the incident is treated as having started now rather than being
 * dropped by the cursor cut.
 */
function startedAt(i: BetterStackIncident): number {
  return Date.parse(String(i.attributes?.started_at ?? '')) || Date.now();
}

// --- Sentry -----------------------------------------------------------------

/**
 * The schema gives the server as `https://{region}.sentry.io/api/0`, with `us`
 * the default region and `de` the other. `sentry.io` without a region still
 * answers and is the safe starting point; the organization's own
 * `links.regionUrl` replaces it once the connector has been tested.
 */
export const SENTRY_API_DEFAULT = 'https://sentry.io/api/0/';

/** How far back each poll looks. A number and one of s, m, h, d, w. */
export const SENTRY_STATS_PERIOD = '1h';

/**
 * `level`, whose documented values are sample, debug, info, warning, error,
 * fatal and unknown. Anything unrecognised falls back to a warning rather than
 * paging someone.
 */
export const SENTRY_SEVERITY: Record<string, Severity | undefined> = {
  fatal: 'critical',
  error: 'critical',
  warning: 'warning',
  unknown: 'warning',
  info: 'info',
  debug: 'info',
  sample: 'info',
};

export interface SentryIssue {
  id: string;
  shortId?: string;
  title?: string;
  culprit?: string;
  permalink?: string;
  level?: string;
  status?: string;
  substatus?: string | null;
  /** A string in the schema, not a number. */
  count?: string;
  userCount?: number;
  firstSeen?: string;
  lastSeen?: string;
  project?: { id?: string; slug?: string; name?: string };
}

/** An organization as `GET /organizations/` returns it. */
export interface SentryOrganization {
  id?: string;
  slug?: string;
  name?: string;
  /** Scopes the token holds in this organization, e.g. `event:read`. */
  access?: string[];
  links?: { organizationUrl?: string; regionUrl?: string };
}

/** `links.regionUrl` is an origin; the API lives under `/api/0/` on it. */
export function sentryApiBase(regionUrl: string | undefined | null): string | null {
  if (!regionUrl) return null;
  try {
    return `${new URL(regionUrl).origin}/api/0/`;
  } catch {
    return null;
  }
}
