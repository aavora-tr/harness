import type {
  ConnectMethod, Integration, IntegrationId, IntegrationStatus, McpToolInfo,
} from '@harness/protocol';
import type { Daemon } from '../core.js';
import { CONNECTORS, connectorById, type RawTool } from './registry.js';
import { providerFor, awsProfiles } from './providers.js';
import { PolicyEngine, toolHash } from '../policy/engine.js';
import { authorize } from './oauth.js';
import { badParams, RpcFailure } from '../handlers.js';
import { ErrorCodes } from '@harness/protocol';

const keychainRef = (id: IntegrationId): string => `integration.${id}`;

export class IntegrationManager {
  constructor(private readonly d: Daemon) {}

  list(): Integration[] {
    return CONNECTORS.map((def) => {
      const row = this.d.store.getIntegrationRow(def.id);
      return {
        id: def.id,
        label: def.label,
        status: (row?.status as IntegrationStatus) ?? 'disconnected',
        account: row?.account ?? null,
        org: row?.org ?? null,
        role: row?.role ?? null,
        readonly: row?.readonly ?? def.readonlyByDefault,
        testedAt: row?.testedAt ?? null,
        limitations: row?.limitations ?? [],
        methods: def.methods,
        error: row?.error ?? null,
      };
    });
  }

  one(id: IntegrationId): Integration {
    const found = this.list().find((i) => i.id === id);
    if (!found) throw badParams(`unknown connector ${id}`);
    return found;
  }

  private mode(id: IntegrationId): 'demo' | 'real' {
    return this.d.store.get(`integration.${id}.mode`) === 'demo' ? 'demo' : 'real';
  }

  private async context(id: IntegrationId) {
    const secret = await this.d.secrets.get(keychainRef(id));
    let fields: Record<string, string> = {};
    try {
      fields = JSON.parse(this.d.store.get(`integration.${id}.fields`) ?? '{}') as Record<string, string>;
    } catch { /* ignore */ }
    return { secret, fields };
  }

  /* ---------------- connect ---------------- */

  async connect(id: IntegrationId, method: ConnectMethod, fields: Record<string, string>): Promise<Integration> {
    const def = connectorById(id);
    if (!def.methods.includes(method)) {
      throw badParams(`${def.label} does not support the "${method}" method`);
    }

    if (method === 'demo') {
      this.d.store.set(`integration.${id}.mode`, 'demo');
      this.d.store.set(`integration.${id}.fields`, JSON.stringify({}));
      await this.d.secrets.remove(keychainRef(id));
      this.d.store.upsertIntegration({ id, status: 'demo', readonly: true, limitations: [] });
      return await this.test(id).then((r) => r.integration);
    }

    this.d.store.set(`integration.${id}.mode`, 'real');

    if (method === 'token') {
      const token = fields.token?.trim();
      if (!token) throw badParams('no token was given');
      await this.d.secrets.set(keychainRef(id), token);
      const { token: _drop, ...rest } = fields;
      this.d.store.set(`integration.${id}.fields`, JSON.stringify(rest));
    } else if (method === 'oauth') {
      if (!def.mcpUrl) throw badParams(`${def.label} has no MCP endpoint to sign in to`);
      let tokens;
      try {
        tokens = await authorize({ mcpUrl: def.mcpUrl, clientName: 'Harness' });
      } catch (e) {
        this.d.store.upsertIntegration({
          id, status: 'error', error: (e as Error).message, readonly: def.readonlyByDefault,
        });
        const out = this.one(id);
        this.d.bus.emit('integration.status', { integration: out });
        throw new RpcFailure(ErrorCodes.internalError, (e as Error).message);
      }
      await this.d.secrets.set(keychainRef(id), tokens.accessToken);
      await this.d.secrets.set(`${keychainRef(id)}.oauth`, JSON.stringify(tokens));
      this.d.store.set(`integration.${id}.fields`, JSON.stringify({ auth: 'oauth' }));
    } else {
      // cli and profile methods carry no secret of their own.
      this.d.store.set(`integration.${id}.fields`, JSON.stringify(fields));
    }

    return await this.test(id).then((r) => r.integration);
  }

  async test(id: IntegrationId): Promise<{ integration: Integration; detail: string }> {
    const def = connectorById(id);
    const mode = this.mode(id);
    const provider = providerFor(id, mode);
    const ctx = await this.context(id);

    try {
      const identity = await provider.test(ctx);
      // A test can discover non-secret settings — Sentry's region API base is
      // only knowable once the organization has answered — so they are merged
      // back into the stored fields rather than rediscovered on every poll.
      if (identity.fields && Object.keys(identity.fields).length) {
        this.d.store.set(
          `integration.${id}.fields`,
          JSON.stringify({ ...ctx.fields, ...identity.fields }),
        );
      }
      this.d.store.upsertIntegration({
        id,
        status: mode === 'demo' ? 'demo' : 'connected',
        account: identity.account, org: identity.org, role: identity.role,
        keychainRef: keychainRef(id),
        readonly: identity.readonly,
        testedAt: Date.now(),
        limitations: identity.limitations,
        error: null,
      });
      const integration = this.one(id);
      this.d.bus.emit('integration.status', { integration });
      this.d.store.appendEvent({
        sessionId: null, source: 'harness', type: 'integration.tested',
        payload: { id, mode, detail: identity.detail }, demo: mode === 'demo',
      });
      return { integration, detail: identity.detail };
    } catch (e) {
      this.d.store.upsertIntegration({
        id, status: 'error', error: (e as Error).message,
        readonly: def.readonlyByDefault, testedAt: Date.now(),
      });
      const integration = this.one(id);
      this.d.bus.emit('integration.status', { integration });
      return { integration, detail: (e as Error).message };
    }
  }

  async disconnect(id: IntegrationId): Promise<Integration> {
    await this.d.secrets.remove(keychainRef(id));
    await this.d.secrets.remove(`${keychainRef(id)}.oauth`);
    this.d.store.set(`integration.${id}.fields`, '{}');
    this.d.store.set(`integration.${id}.mode`, 'real');
    this.d.store.upsertIntegration({ id, status: 'disconnected', readonly: connectorById(id).readonlyByDefault });
    // Drop the connector's tools from the policy so nothing stays callable.
    const policy = structuredClone(this.d.policyEngine.policy);
    const prefix = connectorById(id).toolPrefix;
    for (const name of Object.keys(policy.tools)) {
      if (name.startsWith(prefix)) delete policy.tools[name];
    }
    this.d.setPolicy(policy);
    const integration = this.one(id);
    this.d.bus.emit('integration.status', { integration });
    return integration;
  }

  async skip(id: IntegrationId): Promise<Integration> {
    this.d.store.upsertIntegration({ id, status: 'skipped', readonly: true });
    const integration = this.one(id);
    this.d.bus.emit('integration.status', { integration });
    return integration;
  }

  /* ---------------- tool review and pinning ---------------- */

  async tools(id: IntegrationId): Promise<McpToolInfo[]> {
    const provider = providerFor(id, this.mode(id));
    const ctx = await this.context(id);
    let raw: RawTool[] = [];
    try { raw = await provider.listTools(ctx); } catch { raw = []; }
    return raw.map((t) => this.describe(id, t));
  }

  private describe(id: IntegrationId, t: RawTool): McpToolInfo {
    const risk = PolicyEngine.classify(t.name, t.description, t.annotations);
    const hash = toolHash(t.name, t.description, t.inputSchema);
    const pinned = this.d.store.getPin(id, t.name);
    const entry = this.d.policyEngine.policy.tools[t.name];

    // Defaults by tier: reads allow everywhere, writes ask/deny, destructive never.
    const defaults = {
      read: { interactive: 'allow' as const, oncall: 'allow' as const },
      write: { interactive: 'ask' as const, oncall: 'deny' as const },
      destructive: { interactive: 'deny' as const, oncall: 'deny' as const },
    }[risk];

    const changed = pinned !== null && pinned !== hash;
    return {
      name: t.name,
      description: t.description,
      risk,
      hash,
      changed,
      // A changed tool reverts to the safe default until it is reviewed again.
      interactive: changed ? 'deny' : (entry?.interactive ?? defaults.interactive),
      oncall: changed ? 'deny' : (entry?.oncall ?? defaults.oncall),
    };
  }

  /** Writes the reviewed tools into the policy and pins each one. */
  async approveTools(
    id: IntegrationId,
    choices: { name: string; interactive: 'allow' | 'ask' | 'deny'; oncall: 'allow' | 'ask' | 'deny' }[],
  ): Promise<McpToolInfo[]> {
    const provider = providerFor(id, this.mode(id));
    const ctx = await this.context(id);
    const raw = await provider.listTools(ctx);
    const byName = new Map(raw.map((t) => [t.name, t]));

    const policy = structuredClone(this.d.policyEngine.policy);
    for (const choice of choices) {
      const t = byName.get(choice.name);
      if (!t) continue;
      const risk = PolicyEngine.classify(t.name, t.description, t.annotations);
      // Destructive tools are denied everywhere, whatever the request said.
      const interactive = risk === 'destructive' ? 'deny' : choice.interactive;
      const oncall = risk === 'destructive' ? 'deny' : choice.oncall;
      const hash = toolHash(t.name, t.description, t.inputSchema);
      policy.tools[t.name] = { risk, interactive, oncall, pin: hash };
      this.d.store.pinTool(id, t.name, hash, t.description, risk);
    }
    this.d.setPolicy(policy);
    return await this.tools(id);
  }

  /** Tools whose description or schema moved since approval. */
  async changedTools(): Promise<McpToolInfo[]> {
    const out: McpToolInfo[] = [];
    for (const def of CONNECTORS) {
      const row = this.d.store.getIntegrationRow(def.id);
      if (!row || !['connected', 'demo'].includes(row.status ?? '')) continue;
      for (const t of await this.tools(def.id)) if (t.changed) out.push(t);
    }
    return out;
  }

  profiles(): string[] { return awsProfiles(); }
}
