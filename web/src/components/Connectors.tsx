import { useEffect, useState } from 'preact/hooks';
import type { Integration, IntegrationId, McpToolInfo } from '@harness/protocol';
import { rpc, useStore, guard, refreshIntegrations } from '../store.js';

const PURPOSE: Record<string, string> = {
  betterstack: 'Polls incidents and monitors. This is what wakes on-call mode.',
  sentry: 'Issues, events and first-seen times, correlated against alerts.',
  meticulous: 'Test run diffs and replays for a pull request.',
  github: 'Deploy history, blame, and the one write the harness ever makes: a draft pull request.',
  aws: 'CloudWatch logs and metrics around an alert.',
  atlas: 'Cluster health, slow queries and the performance advisor.',
};

const TOKEN_HINT: Record<string, string> = {
  betterstack: 'A Better Stack API token.',
  sentry: 'A Sentry personal auth token, starting sntryu_.',
  meticulous: 'A Meticulous project API token.',
  atlas: 'A read-only connection string, or an Atlas API key.',
};

const STATUS_TONE: Record<string, string> = {
  connected: 'ok', demo: 'info', error: 'danger', skipped: '', disconnected: '',
};

function ConnectorCard({ i }: { i: Integration }) {
  const [open, setOpen] = useState<'token' | 'profile' | null>(null);
  const [token, setToken] = useState('');
  const [profile, setProfile] = useState('');
  const [readonly, setReadonly] = useState(false);
  const [busy, setBusy] = useState(false);
  const [detail, setDetail] = useState<string | null>(null);

  const act = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setDetail(null);
    await fn();
    await refreshIntegrations();
    setBusy(false);
  };

  const connect = (method: 'oauth' | 'token' | 'cli' | 'profile' | 'demo', fields: Record<string, string> = {}) =>
    act(async () => {
      const r = await guard(() => rpc.call('integration.connect', { id: i.id, method, fields }));
      if (r) setOpen(null);
    });

  const test = () => act(async () => {
    const r = await guard(() => rpc.call('integration.test', { id: i.id }));
    if (r) setDetail(r.detail);
  });

  return (
    <div class="card" data-testid={`connector-${i.id}`} data-status={i.status}>
      <div class="row">
        <div style="flex:1">
          <h3>{i.label}</h3>
          <div class="desc">{PURPOSE[i.id]}</div>
        </div>
        <span class={`pill ${STATUS_TONE[i.status] || 'info'}`} data-testid={`status-${i.id}`}>
          {i.status}
        </span>
      </div>

      {i.status === 'connected' || i.status === 'demo' ? (
        <div style="margin-top:9px;font-size:12px;color:var(--text-dim)" data-testid={`identity-${i.id}`}>
          {i.account ?? 'unknown account'}
          {i.org ? ` · ${i.org}` : ''}
          {i.role ? ` · role: ${i.role}` : ''}
          {i.readonly ? ' · read-only' : ' · has write access'}
        </div>
      ) : null}

      {i.error ? <div class="banner danger" style="margin-top:9px">{i.error}</div> : null}
      {detail ? <div class="banner ok" style="margin-top:9px" data-testid={`detail-${i.id}`}>{detail}</div> : null}

      {i.limitations.map((l) => (
        <div class="banner warn" style="margin-top:8px" key={l} data-testid={`limitation-${i.id}`}>{l}</div>
      ))}

      {open === 'token' ? (
        <div style="margin-top:10px">
          <label class="field">
            <span>{TOKEN_HINT[i.id] ?? 'API token'}</span>
            <input type="password" value={token} data-testid={`token-input-${i.id}`}
                   onInput={(e) => setToken((e.target as HTMLInputElement).value)} />
          </label>
          {!i.readonly && (i.id === 'atlas') ? (
            <label class="row" style="font-size:12px;color:var(--text-dim)">
              <input type="checkbox" style="width:auto" checked={readonly}
                     data-testid={`readonly-${i.id}`}
                     onChange={(e) => setReadonly((e.target as HTMLInputElement).checked)} />
              I confirm this credential is read-only
            </label>
          ) : null}
          <div class="row" style="margin-top:8px">
            <button class="btn primary" disabled={busy || !token} data-testid={`token-save-${i.id}`}
                    onClick={() => void connect('token', { token, readonly: String(readonly) })}>
              Save and test
            </button>
            <button class="btn ghost" onClick={() => setOpen(null)}>Cancel</button>
          </div>
        </div>
      ) : null}

      {open === 'profile' ? (
        <div style="margin-top:10px">
          <label class="field">
            <span>AWS profile name from ~/.aws/config</span>
            <input type="text" value={profile} data-testid={`profile-input-${i.id}`}
                   onInput={(e) => setProfile((e.target as HTMLInputElement).value)} />
            <div class="hint">Use a dedicated read-only role. On-call will not use a profile you have not confirmed.</div>
          </label>
          <label class="row" style="font-size:12px;color:var(--text-dim)">
            <input type="checkbox" style="width:auto" checked={readonly} data-testid={`readonly-${i.id}`}
                   onChange={(e) => setReadonly((e.target as HTMLInputElement).checked)} />
            I confirm this profile is read-only
          </label>
          <div class="row" style="margin-top:8px">
            <button class="btn primary" disabled={busy || !profile} data-testid={`profile-save-${i.id}`}
                    onClick={() => void connect('profile', { profile, readonly: String(readonly) })}>
              Save and test
            </button>
            <button class="btn ghost" onClick={() => setOpen(null)}>Cancel</button>
          </div>
        </div>
      ) : null}

      <div class="row wrap" style="margin-top:11px">
        {i.methods.includes('oauth') ? (
          <button class="btn" disabled={busy} data-testid={`oauth-${i.id}`}
                  onClick={() => void connect('oauth')}>Sign in with OAuth</button>
        ) : null}
        {i.methods.includes('token') ? (
          <button class="btn" disabled={busy} data-testid={`use-token-${i.id}`}
                  onClick={() => setOpen(open === 'token' ? null : 'token')}>Paste a token</button>
        ) : null}
        {i.methods.includes('cli') ? (
          <button class="btn" disabled={busy} data-testid={`cli-${i.id}`}
                  onClick={() => void connect('cli')}>Detect the gh CLI</button>
        ) : null}
        {i.methods.includes('profile') ? (
          <button class="btn" disabled={busy} data-testid={`use-profile-${i.id}`}
                  onClick={() => setOpen(open === 'profile' ? null : 'profile')}>Choose a profile</button>
        ) : null}
        {i.methods.includes('demo') ? (
          <button class="btn" disabled={busy} data-testid={`demo-${i.id}`}
                  onClick={() => void connect('demo')}>Use demo data</button>
        ) : null}
        <span class="spacer" />
        {i.status === 'connected' || i.status === 'demo' ? (
          <>
            <button class="btn sm" disabled={busy} data-testid={`test-${i.id}`}
                    onClick={() => void test()}>Test</button>
            <button class="btn sm ghost" disabled={busy} data-testid={`disconnect-${i.id}`}
                    onClick={() => void act(() => guard(() => rpc.call('integration.disconnect', { id: i.id })))}>
              Disconnect
            </button>
          </>
        ) : (
          <button class="btn sm ghost" disabled={busy} data-testid={`skip-${i.id}`}
                  onClick={() => void act(() => guard(() => rpc.call('integration.skip', { id: i.id })))}>
            Skip
          </button>
        )}
      </div>
    </div>
  );
}

export function Connectors() {
  const integrations = useStore((s) => s.integrations);
  useEffect(() => { void refreshIntegrations(); }, []);
  return (
    <div data-testid="connectors">
      {integrations.map((i) => <ConnectorCard key={i.id} i={i} />)}
    </div>
  );
}

/* ------------------------------------------------------------------ */

export function ToolReview() {
  const integrations = useStore((s) => s.integrations);
  const connected = integrations.filter((i) => i.status === 'connected' || i.status === 'demo');
  return (
    <div data-testid="tool-review">
      {connected.length === 0 ? (
        <div class="empty-state">
          <h3>No connectors to review</h3>
          <div>Connect something, or set it to demo data, and its tools appear here.</div>
        </div>
      ) : connected.map((i) => <ToolGroup key={i.id} id={i.id} label={i.label} />)}
    </div>
  );
}

function ToolGroup({ id, label }: { id: IntegrationId; label: string }) {
  const [tools, setTools] = useState<McpToolInfo[]>([]);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const r = await guard(() => rpc.call('integration.tools', { id }));
    if (r) setTools(r.tools);
  };
  useEffect(() => { void load(); }, [id]);

  const save = async (choices: McpToolInfo[]) => {
    setBusy(true);
    const r = await guard(() => rpc.call('integration.approveTools', {
      id,
      tools: choices.map((t) => ({ name: t.name, interactive: t.interactive, oncall: t.oncall })),
    }));
    if (r) setTools(r.tools);
    setBusy(false);
  };

  const setOne = (name: string, field: 'interactive' | 'oncall', value: 'allow' | 'ask' | 'deny') => {
    setTools((list) => list.map((t) => (t.name === name ? { ...t, [field]: value } : t)));
  };

  const byRisk = (r: string) => tools.filter((t) => t.risk === r);
  const changed = tools.filter((t) => t.changed);

  return (
    <div class="card" data-testid={`toolgroup-${id}`}>
      <div class="row">
        <h3 style="flex:1">{label}</h3>
        <button class="btn sm" disabled={busy || byRisk('read').length === 0}
                data-testid={`approve-reads-${id}`}
                onClick={() => void save(tools.map((t) => (t.risk === 'read'
                  ? { ...t, interactive: 'allow' as const, oncall: 'allow' as const } : t)))}>
          Approve all {byRisk('read').length} reads
        </button>
        <button class="btn sm primary" disabled={busy} data-testid={`save-tools-${id}`}
                onClick={() => void save(tools)}>Save</button>
      </div>

      {changed.length ? (
        <div class="banner warn" style="margin-top:9px" data-testid={`changed-${id}`}>
          <strong>{changed.length} tool(s) changed since you approved them</strong> — they are denied
          until you review them again: {changed.map((t) => t.name).join(', ')}
        </div>
      ) : null}

      <table class="grid" style="margin-top:9px">
        <thead>
          <tr>
            <th>Tool</th><th style="width:80px">Risk</th>
            <th style="width:110px">Interactive</th><th style="width:110px">On-call</th>
          </tr>
        </thead>
        <tbody>
          {(['read', 'write', 'destructive'] as const).flatMap((risk) =>
            byRisk(risk).map((t) => (
              <tr key={t.name} data-testid={`tool-${t.name}`} data-risk={t.risk}>
                <td>
                  <div class="mono" style="color:var(--text)">{t.name.replace(/^mcp__[^_]+__/, '')}</div>
                  <div style="color:var(--text-faint);font-size:11.5px">{t.description}</div>
                </td>
                <td><span class={`pill ${t.risk}`}>{t.risk}</span></td>
                <td>
                  <select value={t.interactive} disabled={t.risk === 'destructive'}
                          data-testid={`interactive-${t.name}`}
                          onChange={(e) => setOne(t.name, 'interactive',
                            (e.target as HTMLSelectElement).value as 'allow')}>
                    <option value="allow">allow</option>
                    <option value="ask">ask</option>
                    <option value="deny">deny</option>
                  </select>
                </td>
                <td>
                  <select value={t.oncall} disabled={t.risk === 'destructive'}
                          data-testid={`oncall-${t.name}`}
                          onChange={(e) => setOne(t.name, 'oncall',
                            (e.target as HTMLSelectElement).value as 'allow')}>
                    <option value="allow">allow</option>
                    <option value="ask">ask (becomes deny)</option>
                    <option value="deny">deny</option>
                  </select>
                </td>
              </tr>
            )))}
        </tbody>
      </table>
      <div class="hint">
        Destructive tools are denied everywhere and cannot be changed here. In on-call mode, "ask" is
        treated as deny.
      </div>
    </div>
  );
}
