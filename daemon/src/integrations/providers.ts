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
import { parseConnectionString, atlasGet, type AtlasGroups } from './atlas.js';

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

/**
 * Where the AWS CLI looks for its two files. `AWS_CONFIG_FILE` and
 * `AWS_SHARED_CREDENTIALS_FILE` override the defaults — both documented in the
 * CLI user guide and implemented in botocore's configprovider.
 */
export function awsConfigPaths(env: NodeJS.ProcessEnv = process.env): { config: string; credentials: string } {
  return {
    config: env.AWS_CONFIG_FILE || join(homedir(), '.aws', 'config'),
    credentials: env.AWS_SHARED_CREDENTIALS_FILE || join(homedir(), '.aws', 'credentials'),
  };
}

/**
 * Section names, as botocore splits them: shell-style, so `[profile "my name"]`
 * is two parts and the name is unquoted. A section whose name is not exactly
 * two parts is dropped, which is what `_parse_section` does.
 */
function sectionParts(name: string): string[] {
  const parts: string[] = [];
  let cur = '';
  let quote: '"' | "'" | null = null;
  let started = false;
  for (const ch of name) {
    if (quote) {
      if (ch === quote) quote = null; else cur += ch;
      continue;
    }
    if (ch === '"' || ch === "'") { quote = ch; started = true; continue; }
    if (/\s/.test(ch)) {
      if (started) { parts.push(cur); cur = ''; started = false; }
      continue;
    }
    cur += ch; started = true;
  }
  if (started) parts.push(cur);
  return parts;
}

/** Every `[section]` header in an INI file, in order. */
function iniSections(file: string): string[] {
  if (!existsSync(file)) return [];
  const out: string[] = [];
  try {
    for (const line of readFileSync(file, 'utf8').split('\n')) {
      const trimmed = line.trim();
      // An indented line is a subsection value, not a section header.
      if (line !== line.trimStart()) continue;
      if (trimmed.startsWith('#') || trimmed.startsWith(';')) continue;
      const m = /^\[([^\]]*)\]/.exec(trimmed);
      if (m) out.push(m[1]!.trim());
    }
  } catch { /* ignore */ }
  return out;
}

/**
 * The named profiles the AWS CLI would see, following botocore's own rules
 * (`configloader.build_profile_map`):
 *
 * - in the config file, `[default]` is a profile, `[profile X]` is profile X,
 *   and `[sso-session X]`, `[services X]` and anything else are not;
 * - in the credentials file every section is a profile, with no `profile`
 *   prefix to strip.
 *
 * Getting this wrong offered `sso-session my-sso` as a profile to run commands
 * against, which is not one.
 */
export function awsProfiles(env: NodeJS.ProcessEnv = process.env): string[] {
  const out = new Set<string>();
  const paths = awsConfigPaths(env);

  for (const name of iniSections(paths.config)) {
    if (name === 'default') { out.add('default'); continue; }
    const parts = sectionParts(name);
    if (parts[0] === 'profile') {
      // Exactly two parts, as _parse_section requires; otherwise dropped.
      if (parts.length === 2 && parts[1]) out.add(parts[1]);
      continue;
    }
    // sso-session, services, plugins and anything else are not profiles.
  }

  // The credentials file has no `profile ` prefix: the section name is the
  // profile name, verbatim.
  for (const name of iniSections(paths.credentials)) {
    if (name) out.add(name);
  }
  return [...out];
}

export const awsProvider: ConnectorProvider = {
  async test(ctx) {
    const profile = ctx.fields.profile;
    if (!profile) throw new Error('no AWS profile chosen');
    if (!awsProfiles().includes(profile)) {
      throw new Error(`no AWS profile named ${profile} in the config or credentials file`);
    }
    // `sts get-caller-identity` is the cheapest call that proves a profile
    // resolves, and the only one every identity may make. Its response carries
    // UserId, Account and Arn — see botocore's own service model for STS,
    // sts/2011-06-15/service-2.json, GetCallerIdentityResponse.
    const { stdout } = await exec('aws', [
      'sts', 'get-caller-identity',
      '--profile', profile,
      '--output', 'json',
      // Without this the CLI can page its output through less and wait for a
      // person. Nothing here has one.
      '--no-cli-pager',
    ], { env: { ...process.env, AWS_PAGER: '' } });
    const id = JSON.parse(stdout) as { Account?: string; Arn?: string; UserId?: string };
    const confirmedReadonly = ctx.fields.readonly === 'true';
    return {
      account: id.Arn ?? null, org: id.Account ?? null, role: profile,
      readonly: confirmedReadonly,
      limitations: confirmedReadonly
        // Said plainly: this is the operator's word, not something checked.
        // Proving a principal is read-only would mean simulating every action
        // against its policies, which needs IAM permissions a read-only role
        // is unlikely to hold.
        ? ['Read-only is attested by whoever connected this profile, not verified against IAM.']
        : ['Not confirmed read-only, so on-call mode will not use this profile.'],
      detail: `profile ${profile} resolves to ${id.Arn ?? 'an unknown identity'}`,
    };
  },
  async listTools() { return demoTools('aws'); },
};

export const atlasProvider: ConnectorProvider = {
  async test(ctx) {
    const secret = ctx.secret;
    if (!secret) throw new Error('no Atlas connection string or API key stored');

    // The connector offers two ways in and the hint promises both, so both
    // work. An Administration API key is `publicKey:privateKey`.
    if (!/^mongodb(\+srv)?:\/\//.test(secret)) {
      return await atlasApiKeyIdentity(secret, ctx);
    }

    // Parsed by the driver specification's own algorithm; the password is
    // never returned by the parser, so it cannot reach a log from here.
    const parsed = parseConnectionString(secret);
    const confirmedReadonly = ctx.fields.readonly === 'true';
    const limitations: string[] = confirmedReadonly
      ? ['Read-only is attested by whoever connected this connection string, not verified against the cluster.']
      : ['Not confirmed read-only, so on-call mode will not use this connection.'];
    if (!parsed.username) {
      limitations.push('the connection string carries no user, so credentials must come from elsewhere');
    }
    return {
      account: parsed.hosts.join(','),
      org: null,
      // The user in the string wins over a separately typed one, since it is
      // the one that will actually authenticate.
      role: parsed.username ?? ctx.fields.user ?? null,
      readonly: confirmedReadonly,
      limitations,
      detail: `${parsed.scheme} connection string for ${parsed.hosts.join(', ')}`
        + (parsed.authDatabase ? `, auth database ${parsed.authDatabase}` : ''),
    };
  },
  async listTools() { return demoTools('atlas'); },
};

/**
 * An Atlas Administration API key, which authenticates with HTTP Digest.
 * `listGroups` is the cheapest call that says what the key can see.
 */
async function atlasApiKeyIdentity(secret: string, ctx: ProviderContext): Promise<Identity> {
  const i = secret.indexOf(':');
  if (i <= 0 || i === secret.length - 1) {
    throw new Error(
      'that is neither a MongoDB connection string nor an Atlas API key; '
      + 'an API key is written publicKey:privateKey',
    );
  }
  const publicKey = secret.slice(0, i);
  const privateKey = secret.slice(i + 1);
  const body = await atlasGet('/api/atlas/v2/groups', publicKey, privateKey) as AtlasGroups;
  const groups = body.results ?? [];
  const confirmedReadonly = ctx.fields.readonly === 'true';
  const limitations: string[] = confirmedReadonly
    ? ['Read-only is attested by whoever connected this key, not verified against its Atlas roles.']
    : ['Not confirmed read-only, so on-call mode will not use this key.'];
  if (groups.length > 1) {
    limitations.push(`the key reaches ${groups.length} projects`);
  }
  if (!groups.length) {
    limitations.push('the key can see no projects, so there is nothing to read');
  }
  return {
    account: `Atlas API key ${publicKey}`,
    org: groups[0]?.orgId ?? null,
    role: null,
    readonly: confirmedReadonly,
    limitations,
    detail: `key works; ${body.totalCount ?? groups.length} project(s)`
      + (groups[0]?.name ? `, first is ${groups[0].name}` : ''),
  };
}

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
