import { demoIncidents, demoSentryIssues, demoMeticulousRuns, demoDeploys, demoLogLines } from './fixtures.js';

/** Canned MCP tool results for demo mode, keyed by tool name. */
export function mockMcpResult(name: string, input: Record<string, unknown>): string {
  const bare = name.replace(/^mcp__[^_]+__/, '');
  switch (true) {
    case /whoami/.test(bare):
      return JSON.stringify({ account: 'demo@example.com', org: 'demo-org', role: 'Member' });
    case /list_incidents|incidents/.test(bare):
      return JSON.stringify(demoIncidents().slice(0, Number(input.limit ?? 3)));
    case /get_issue|issue/.test(bare):
      return JSON.stringify(demoSentryIssues()[0]);
    case /list_issues|issues/.test(bare):
      return JSON.stringify(demoSentryIssues());
    case /test_run|runs/.test(bare):
      return JSON.stringify(demoMeticulousRuns());
    case /deploy|pull_request|commits/.test(bare):
      return JSON.stringify(demoDeploys());
    case /logs|filter_log_events/.test(bare):
      return demoLogLines().join('\n');
    case /list_databases|list_clusters/.test(bare):
      return JSON.stringify({ clusters: [{ name: 'cluster0', state: 'IDLE', tier: 'M30' }] });
    default:
      return JSON.stringify({ ok: true, tool: name, demo: true });
  }
}
