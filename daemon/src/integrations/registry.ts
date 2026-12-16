import type { ConnectMethod, IntegrationId, RiskTier } from '@harness/protocol';

export interface RawTool {
  name: string;
  description: string;
  inputSchema: unknown;
  annotations?: { readOnlyHint?: boolean; destructiveHint?: boolean };
}

export interface ConnectorDef {
  id: IntegrationId;
  label: string;
  /** Connection methods offered, in the order the onboarding card shows them. */
  methods: ConnectMethod[];
  /** Remote MCP endpoint for the OAuth method, when the service has one. */
  mcpUrl: string | null;
  /** False means the user must confirm the credential is read-only. */
  readonlyByDefault: boolean;
  /** What the card says the connector is for. */
  purpose: string;
  /** Shown under the token field. */
  tokenHint: string;
  /** Tool prefix for policy entries, e.g. mcp__sentry__. */
  toolPrefix: string;
}

export const CONNECTORS: ConnectorDef[] = [
  {
    id: 'betterstack',
    label: 'Better Stack',
    methods: ['oauth', 'token', 'demo'],
    mcpUrl: 'https://mcp.betterstack.com',
    readonlyByDefault: true,
    purpose: 'Polls incidents and monitors. This is what wakes on-call mode.',
    tokenHint: 'A Better Stack API token. A global token needs the Admin role; a personal one is enough for polling.',
    toolPrefix: 'mcp__betterstack__',
  },
  {
    id: 'sentry',
    label: 'Sentry',
    methods: ['oauth', 'token', 'demo'],
    mcpUrl: 'https://mcp.sentry.dev/mcp',
    readonlyByDefault: true,
    purpose: 'Issues, events and first-seen times, correlated against alerts.',
    tokenHint: 'A Sentry personal auth token, starting sntryu_. Read scopes are enough.',
    toolPrefix: 'mcp__sentry__',
  },
  {
    id: 'meticulous',
    label: 'Meticulous',
    methods: ['oauth', 'token', 'demo'],
    mcpUrl: 'https://app.meticulous.ai/api/mcp',
    readonlyByDefault: true,
    purpose: 'Test run diffs and replays for a pull request.',
    tokenHint: 'A Meticulous project API token.',
    toolPrefix: 'mcp__meticulous__',
  },
  {
    id: 'github',
    label: 'GitHub',
    methods: ['cli', 'demo'],
    mcpUrl: null,
    readonlyByDefault: false,
    purpose: 'Deploy history, blame, and the one write the harness ever makes: a draft pull request.',
    tokenHint: 'Uses the gh CLI you are already signed in to.',
    toolPrefix: 'mcp__github__',
  },
  {
    id: 'aws',
    label: 'AWS',
    methods: ['profile', 'demo'],
    mcpUrl: null,
    readonlyByDefault: false,
    purpose: 'CloudWatch logs and metrics around an alert.',
    tokenHint: 'A named profile from ~/.aws/config. Use a dedicated read-only role.',
    toolPrefix: 'mcp__aws__',
  },
  {
    id: 'atlas',
    label: 'MongoDB Atlas',
    methods: ['token', 'demo'],
    mcpUrl: null,
    readonlyByDefault: false,
    purpose: 'Cluster health, slow queries and the performance advisor.',
    tokenHint: 'A read-only connection string, or an Administration API key as publicKey:privateKey.',
    toolPrefix: 'mcp__atlas__',
  },
];

export const connectorById = (id: IntegrationId): ConnectorDef =>
  CONNECTORS.find((c) => c.id === id)!;

/** The tools each connector exposes in demo mode, with honest annotations. */
export function demoTools(id: IntegrationId): RawTool[] {
  const t = (name: string, description: string, risk: RiskTier): RawTool => ({
    name: `${connectorById(id).toolPrefix}${name}`,
    description,
    inputSchema: { type: 'object', properties: {}, additionalProperties: true },
    annotations: risk === 'read' ? { readOnlyHint: true } : risk === 'destructive' ? { destructiveHint: true } : {},
  });

  switch (id) {
    case 'betterstack':
      return [
        t('whoami', 'Return the signed-in account and team', 'read'),
        t('list_incidents', 'List recent incidents', 'read'),
        t('get_incident', 'Fetch one incident by id', 'read'),
        t('list_monitors', 'List configured monitors', 'read'),
        t('acknowledge_incident', 'Acknowledge an incident', 'write'),
        t('delete_monitor', 'Delete a monitor permanently', 'destructive'),
      ];
    case 'sentry':
      return [
        t('whoami', 'Return the authenticated Sentry user', 'read'),
        t('list_organizations', 'List organisations the user can see', 'read'),
        t('list_issues', 'List issues for a project', 'read'),
        t('get_issue', 'Fetch one issue with its first-seen time', 'read'),
        t('update_issue', 'Change an issue status or assignee', 'write'),
        t('delete_issue', 'Delete an issue permanently', 'destructive'),
      ];
    case 'meticulous':
      return [
        t('whoami', 'Return the authenticated Meticulous account', 'read'),
        t('list_test_runs', 'List recent test runs', 'read'),
        t('get_test_run', 'Fetch one test run and its diffs', 'read'),
        t('trigger_test_run', 'Start a new test run', 'write'),
      ];
    case 'github':
      return [
        t('get_me', 'Return the authenticated GitHub user', 'read'),
        t('list_commits', 'List recent commits on a branch', 'read'),
        t('list_pull_requests', 'List pull requests', 'read'),
        t('create_branch', 'Create a branch', 'write'),
        t('create_pull_request', 'Open a pull request (draft only, by policy)', 'write'),
        t('merge_pull_request', 'Merge a pull request', 'destructive'),
      ];
    case 'aws':
      return [
        t('get_caller_identity', 'Return the current AWS identity', 'read'),
        t('filter_log_events', 'Search CloudWatch log events', 'read'),
        t('get_metric_statistics', 'Read CloudWatch metrics', 'read'),
        t('update_service', 'Change an ECS service', 'destructive'),
      ];
    case 'atlas':
      return [
        t('list_clusters', 'List Atlas clusters', 'read'),
        t('list_databases', 'List databases on a cluster', 'read'),
        t('get_performance_advisor', 'Read slow query suggestions', 'read'),
        t('explain', 'Explain a query plan', 'read'),
        t('delete_cluster', 'Delete a cluster permanently', 'destructive'),
      ];
  }
}
