import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { readFileSync, existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import type { IntegrationId } from '@harness/protocol';
import { connectorById, demoTools, type RawTool } from './registry.js';
import {
  METICULOUS_API, meticulousGet,
  BETTERSTACK_API, type BetterStackIncidentsResponse,
  SENTRY_API_DEFAULT, sentryApiBase, type SentryOrganization,
} from '../pollers/real.js';
import { demoIncidents, demoSentryIssues, demoMeticulousRuns } from './mock/fixtures.js';

const exec = promisify(execFile);

/**
 * `GH_PROMPT_DISABLED` turns off interactive prompting and `NO_COLOR` keeps
 * ANSI escapes out of parsed output. Both are documented in `gh help
 * environment`. Nothing here should ever wait for a person at a terminal.
 */
export const GH_ENV = { GH_PROMPT_DISABLED: '1', NO_COLOR: '1' } as const;

export interface Identity {
  account: string | null;
  org: string | null;
  role: string | null;
  readonly: boolean;
  limitations: string[];
  detail: string;
  /**
   * Non-secret settings the test discovered, merged into the connector's
   * stored fields. Sentry uses it for the organization's region API base.
   */
  fields?: Record<string, string>;
}

export interface ProviderContext {
  /** The stored credential, if this connector has one. */
  secret: string | null;
  fields: Record<string, string>;
}

export interface ConnectorProvider {
  test(ctx: ProviderContext): Promise<Identity>;
  listTools(ctx: ProviderContext): Promise<RawTool[]>;
}

const DEMO_LIMIT = 'Demo data. Nothing here came from a real account.';

/** Demo provider: no network, deterministic, clearly labelled. */
export function demoProvider(id: IntegrationId): ConnectorProvider {
  return {
    async test(): Promise<Identity> {
      const counts: Record<IntegrationId, string> = {
        betterstack: `${demoIncidents().length} demo incidents available`,
        sentry: `${demoSentryIssues().length} demo issues available`,
        meticulous: `${demoMeticulousRuns().length} demo test runs available`,
        github: 'demo repository demo/api',
        aws: 'demo account 000000000000',
        atlas: 'demo cluster cluster0',
      };
      return {
        account: 'demo@example.com',
        org: 'demo-org',
        role: 'Member',
        readonly: true,
        limitations: [DEMO_LIMIT],
        detail: counts[id],
      };
    },
    async listTools(): Promise<RawTool[]> { return demoTools(id); },
  };
}

async function getJson(url: string, token: string): Promise<unknown> {
  const res = await fetch(url, {
    headers: { authorization: `Bearer ${token}`, accept: 'application/json' },
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  return await res.json();
}

export const sentryProvider: ConnectorProvider = {
  async test(ctx) {
    if (!ctx.secret) throw new Error('no Sentry token stored');
    // `GET /organizations/` is the only documented endpoint that says anything
    // about who the token is. There is no whoami in the public schema, so the
    // token is described by what it can reach rather than by a user. See
    // daemon/src/pollers/real.ts for where the shapes come from.
    const base = ctx.fields.apiBase || ctx.fields.host || SENTRY_API_DEFAULT;
    const orgs = await getJson(
      new URL('organizations/?per_page=100', base).toString(), ctx.secret,
    ) as SentryOrganization[];
    if (!orgs.length) {
      throw new Error('the token can see no organizations, so there is nothing to poll');
    }
    const org = orgs[0]!;
    const slug = org.slug ?? null;
    const scopes = org.access ?? [];
    const limitations: string[] = [];

    // `access` is the token's own scope list in that organization, which is a
    // better answer than a role: a role has to be mapped to permissions, and
    // the mapping is not in the schema.
    const canRead = scopes.some((sc) => sc === 'event:read' || sc === 'event:admin' || sc === 'event:write');
    if (scopes.length && !canRead) {
      limitations.push('the token has no event:read scope, so issues cannot be listed');
    }
    const writes = scopes.filter((sc) => /:(write|admin)$/.test(sc));
    if (writes.length) {
      limitations.push(
        `the token also holds ${writes.join(', ')}; the harness only ever reads, `
        + 'but a read-only token would be a tighter fit',
      );
    }
    if (orgs.length > 1) {
      limitations.push(
        `the token reaches ${orgs.length} organizations; only ${slug ?? 'the first'} is polled`,
      );
    }

    // An organization in the EU is not reachable on the US host. The region's
    // own API base is reported by the organization, so it is stored rather
    // than assumed, and the poller uses it.
    const apiBase = sentryApiBase(org.links?.regionUrl);
    if (!apiBase && !ctx.fields.apiBase) {
      limitations.push('the organization reported no region URL, so the default host is used');
    }

    return {
      account: slug ? `Sentry token for ${org.name ?? slug}` : 'Sentry token',
      org: slug,
      // There is no documented way to ask the API for the token's own role.
      role: null,
      readonly: writes.length === 0,
      limitations,
      detail: `token works; ${orgs.length} organization(s), `
        + `${scopes.length} scope(s) in ${slug ?? 'the first'}`,
      fields: apiBase ? { apiBase } : undefined,
    };
  },
  async listTools() { return demoTools('sentry'); },
};

export const betterstackProvider: ConnectorProvider = {
  async test(ctx) {
    if (!ctx.secret) throw new Error('no Better Stack token stored');
    // One incident is enough to prove the token reaches the Incidents API and
    // to learn which team it is scoped to. See daemon/src/pollers/real.ts for
    // where the host, the version and the response shape come from.
    const url = new URL(`${BETTERSTACK_API}incidents`);
    url.searchParams.set('per_page', '1');
    let body: BetterStackIncidentsResponse;
    try {
      body = await getJson(url.toString(), ctx.secret) as BetterStackIncidentsResponse;
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      if (message.startsWith('401')) throw new Error('Better Stack rejected the token (401)');
      if (message.startsWith('403')) {
        throw new Error(
          'the token cannot read incidents (403) — it may be scoped to another '
          + 'application, or the role may be below Responder',
        );
      }
      throw err;
    }
    const first = body.data?.[0]?.attributes ?? {};
    const team = typeof first.team_name === 'string' ? first.team_name : null;
    const teamId = typeof first.team_id === 'string' ? first.team_id : null;
    const total = body.pagination?.total_count;
    const limitations: string[] = [
      // Nothing here writes, but the API itself can: acknowledge, resolve,
      // escalate and reopen all live under the same token.
      'read-only use only; the harness never acknowledges, resolves or escalates',
    ];
    if (!teamId) {
      limitations.push(
        'no incident was visible, so the team could not be determined; a global '
        + 'token will poll across every team it can reach',
      );
    }
    return {
      account: 'Better Stack Incidents API token',
      org: teamId,
      role: null,
      readonly: true,
      limitations,
      detail: team
        ? `token works for team ${team}${total === undefined ? '' : `; ${total} incident(s)`}`
        : `token works${total === undefined ? '' : `; ${total} incident(s)`}`,
    };
  },
  async listTools() { return demoTools('betterstack'); },
};

export const meticulousProvider: ConnectorProvider = {
  async test(ctx) {
    if (!ctx.secret) throw new Error('no Meticulous token stored');
    // `whoami` says what the token actually is, which decides what to tell
    // the user about its reach. See daemon/src/pollers/real.ts for where the
    // endpoints and the bare-token header come from.
    const who = await meticulousGet(`${METICULOUS_API}agent/whoami`, ctx.secret) as {
      authenticatedVia?: 'oauth' | 'project-api-token';
      email?: string;
      organizations?: { name: string; role: string | null }[];
      selectedProject?: string | null;
    };

    // `selectedProject` is an `organization/project` slug. It is kept whole in
    // `org`, because that is the scope the token actually has and the value
    // the poller needs; the organization alone would not identify a project.
    const project = who.selectedProject ?? null;
    const org = project ?? who.organizations?.[0]?.name ?? null;
    const viaToken = who.authenticatedVia === 'project-api-token';

    const limitations: string[] = [];
    if (!project) {
      limitations.push('No default project is set, so test runs cannot be polled until one is '
        + 'chosen with `meticulous auth set-project`.');
    }
    if (!viaToken) {
      limitations.push('This is a user login rather than a project API token, so it carries '
        + 'whatever that account can do, which is more than polling needs.');
    }

    let detail = viaToken
      ? 'project API token accepted'
      : `signed in as ${who.email ?? 'a user account'}`;
    if (project) {
      const runs = await meticulousGet(
        `${METICULOUS_API}agent/projects/test-runs?limit=1&project=${encodeURIComponent(project)}`,
        ctx.secret,
      ) as { testRuns?: unknown[] };
      detail += `; ${project} has ${runs.testRuns?.length ? 'recent' : 'no recent'} test runs`;
    }

    return {
      account: who.email ?? (viaToken ? 'Meticulous project token' : 'Meticulous account'),
      org,
      role: viaToken ? 'project token' : (who.organizations?.[0]?.role ?? null),
      // Only read endpoints are ever called, but a token is not read-only by
      // itself: a project API token is scoped to its project, a user login is
      // not scoped at all.
      readonly: viaToken,
      limitations,
      detail,
    };
  },
  async listTools() { return demoTools('meticulous'); },
};

export const githubProvider: ConnectorProvider = {
  async test() {
    try {
      // `gh api user` is `GET /user` (users/get-authenticated in GitHub's
      // published OpenAPI description), whose response always carries `login`.
      // `--jq` is a documented flag of `gh api`. GH_PROMPT_DISABLED is a
      // documented environment variable; without it gh may block on a prompt,
      // which in on-call mode would hang with nobody watching.
      const { stdout } = await exec(
        'gh', ['api', 'user', '--jq', '.login'], { env: { ...process.env, ...GH_ENV } },
      );
      const login = stdout.trim();
      let scopes: string | null = null;
      try {
        // `gh auth status` prints the token's scopes. It is best-effort: a
        // fine-grained token or GH_TOKEN reports none, which is not an error.
        const { stdout: status } = await exec(
          'gh', ['auth', 'status'], { env: { ...process.env, ...GH_ENV } },
        );
        scopes = /Token scopes:\s*(.*)/.exec(status)?.[1]?.trim() ?? null;
      } catch { /* not fatal: the api call above already proved the token works */ }
      return {
        account: login, org: null, role: null,
        readonly: false,
        limitations: [
          'Writes are limited to pushing branches and opening draft pull requests.',
          ...(scopes ? [`gh token scopes: ${scopes}`] : []),
        ],
        detail: `gh is signed in as ${login}`,
      };
    } catch (e) {
      throw new Error(`gh is not signed in: ${(e as Error).message}`);
    }
  },
  async listTools() { return demoTools('github'); },
};

export function awsProfiles(): string[] {
  const out = new Set<string>();
  for (const file of [join(homedir(), '.aws', 'config'), join(homedir(), '.aws', 'credentials')]) {
    if (!existsSync(file)) continue;
    try {
      for (const line of readFileSync(file, 'utf8').split('\n')) {
        const m = /^\[(?:profile\s+)?([^\]]+)\]/.exec(line.trim());
        if (m?.[1]) out.add(m[1]);
      }
    } catch { /* ignore */ }
  }
  return [...out];
}

export const awsProvider: ConnectorProvider = {
  async test(ctx) {
    const profile = ctx.fields.profile;
    if (!profile) throw new Error('no AWS profile chosen');
    const { stdout } = await exec('aws', ['sts', 'get-caller-identity', '--profile', profile, '--output', 'json']);
    const id = JSON.parse(stdout) as { Account?: string; Arn?: string };
    const confirmedReadonly = ctx.fields.readonly === 'true';
    return {
      account: id.Arn ?? null, org: id.Account ?? null, role: profile,
      readonly: confirmedReadonly,
      limitations: confirmedReadonly
        ? []
        : ['Not confirmed read-only, so on-call mode will not use this profile.'],
      detail: `profile ${profile} resolves to ${id.Arn ?? 'an unknown identity'}`,
    };
  },
  async listTools() { return demoTools('aws'); },
};

export const atlasProvider: ConnectorProvider = {
  async test(ctx) {
    const uri = ctx.secret;
    if (!uri) throw new Error('no Atlas connection string or API key stored');
    if (!/^mongodb(\+srv)?:\/\//.test(uri)) {
      throw new Error('that does not look like a MongoDB connection string');
    }
    const host = /@([^/?]+)/.exec(uri)?.[1] ?? 'unknown host';
    const confirmedReadonly = ctx.fields.readonly === 'true';
    return {
      account: host, org: null, role: ctx.fields.user ?? null,
      readonly: confirmedReadonly,
      limitations: confirmedReadonly
        ? []
        : ['Not confirmed read-only, so on-call mode will not use this connection.'],
      detail: `connection string parsed for ${host}`,
    };
  },
  async listTools() { return demoTools('atlas'); },
};

export function realProvider(id: IntegrationId): ConnectorProvider {
  switch (id) {
    case 'sentry': return sentryProvider;
    case 'betterstack': return betterstackProvider;
    case 'meticulous': return meticulousProvider;
    case 'github': return githubProvider;
    case 'aws': return awsProvider;
    case 'atlas': return atlasProvider;
  }
}

export function providerFor(id: IntegrationId, mode: 'demo' | 'real'): ConnectorProvider {
  return mode === 'demo' ? demoProvider(id) : realProvider(id);
}

export { connectorById };
