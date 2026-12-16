/**
 * Demo data. Everything here is invented and is labelled as demo wherever it
 * reaches the UI. The secrets below are deliberate decoys: the scrubber tests
 * assert they never reach the model, and the "no secrets on disk" test greps
 * logs and the database for them.
 */

export const FIXTURE_SECRETS = {
  awsKey: 'AKIAIOSFODNN7EXAMPLE',
  githubToken: 'ghp_FAKEfake1234567890abcdefGHIJKLmnopQR',
  anthropicKey: 'sk-ant-api03-FAKEfakeFAKEfake1234567890abcdef',
  sentryToken: 'sntryu_FAKEfake1234567890abcdef1234567890ab',
  mongoUri: 'mongodb+srv://svc_api:Sup3rS3cret@cluster0.abcd.mongodb.net/prod',
  jwt: 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.dBjftJeZ4CVPmB92K27uhbUJU1p1r_wW1gFWFOEjXk',
  email: 'oncall.engineer@example.com',
} as const;

export interface MockIncident {
  id: string;
  monitorId: string;
  monitorName: string;
  cause: string;
  severity: 'critical' | 'warning';
  startedAt: number;
  url: string;
  /** What the triage agent should conclude, so demo runs are deterministic. */
  expect: 'code' | 'infra' | 'unsure';
}

export function demoIncidents(now = Date.now()): MockIncident[] {
  return [
    {
      id: 'inc_1001',
      monitorId: 'mon_api_health',
      monitorName: 'api.example.com /health',
      cause: 'HTTP 500 returned on 14 of 20 checks',
      severity: 'critical',
      startedAt: now - 4 * 60_000,
      url: 'https://uptime.betterstack.com/incidents/1001',
      expect: 'code',
    },
    {
      id: 'inc_1002',
      monitorId: 'mon_db_latency',
      monitorName: 'cluster0 primary latency',
      cause: 'p99 read latency above 2000ms for 5 minutes',
      severity: 'warning',
      startedAt: now - 9 * 60_000,
      url: 'https://uptime.betterstack.com/incidents/1002',
      expect: 'infra',
    },
    {
      id: 'inc_1003',
      monitorId: 'mon_cdn_edge',
      monitorName: 'cdn edge europe',
      cause: 'Intermittent TLS handshake failures',
      severity: 'warning',
      startedAt: now - 15 * 60_000,
      url: 'https://uptime.betterstack.com/incidents/1003',
      expect: 'unsure',
    },
  ];
}

export function demoSentryIssues(now = Date.now()) {
  return [
    {
      id: 'SENTRY-1',
      shortId: 'API-7F',
      title: "TypeError: Cannot read properties of undefined (reading 'tier')",
      culprit: 'src/billing/resolvePlan.ts in resolvePlan',
      count: 412,
      firstSeen: now - 5 * 60_000,
      lastSeen: now - 30_000,
      level: 'error' as const,
      url: 'https://sentry.io/organizations/demo/issues/1/',
    },
    {
      id: 'SENTRY-2',
      shortId: 'API-80',
      title: 'MongoNetworkTimeoutError: connection timed out',
      culprit: 'src/db/client.ts in withRetry',
      count: 37,
      firstSeen: now - 11 * 60_000,
      lastSeen: now - 60_000,
      level: 'warning' as const,
      url: 'https://sentry.io/organizations/demo/issues/2/',
    },
  ];
}

export function demoMeticulousRuns(now = Date.now()) {
  return [
    {
      id: 'run_55',
      status: 'failed' as const,
      branch: 'main',
      commit: 'a1b2c3d',
      screensTested: 48,
      diffs: 3,
      createdAt: now - 6 * 60_000,
      url: 'https://app.meticulous.ai/projects/demo/runs/55',
    },
    {
      id: 'run_54',
      status: 'passed' as const,
      branch: 'main',
      commit: '9f8e7d6',
      screensTested: 48,
      diffs: 0,
      createdAt: now - 70 * 60_000,
      url: 'https://app.meticulous.ai/projects/demo/runs/54',
    },
  ];
}

/** Deploys and merged PRs the triage agent correlates against. */
export function demoDeploys(now = Date.now()) {
  return [
    {
      sha: 'a1b2c3d',
      title: 'Add tiered billing to plan resolver (#412)',
      author: 'dev@example.com',
      mergedAt: now - 7 * 60_000,
      url: 'https://github.com/demo/api/pull/412',
    },
    {
      sha: '9f8e7d6',
      title: 'Bump logging library (#410)',
      author: 'dev2@example.com',
      mergedAt: now - 3 * 60 * 60_000,
      url: 'https://github.com/demo/api/pull/410',
    },
  ];
}

/**
 * Log lines deliberately laced with credentials, to prove the scrubber runs
 * before anything reaches the model.
 */
export function demoLogLines(): string[] {
  return [
    `[info] starting worker region=eu-west-1 key=${FIXTURE_SECRETS.awsKey}`,
    `[error] resolvePlan failed: TypeError: Cannot read properties of undefined (reading 'tier')`,
    `[debug] mongo connect uri=${FIXTURE_SECRETS.mongoUri}`,
    `[warn] retrying upstream auth=Bearer ${FIXTURE_SECRETS.jwt}`,
    `[info] paging ${FIXTURE_SECRETS.email} via on-call rota`,
    `[error] 14 of 20 health checks returned 500 in the last 4 minutes`,
  ];
}
