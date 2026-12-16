import { useEffect, useState } from 'preact/hooks';
import {
  rpc, useStore, guard, refreshPolicy, refreshStatus, refreshOnboarding,
  refreshProjects, set,
} from '../store.js';
import { Connectors, ToolReview } from './Connectors.js';

type Tab = 'model' | 'projects' | 'connectors' | 'tools' | 'oncall' | 'policy';

const TABS: { id: Tab; label: string }[] = [
  { id: 'model', label: 'Model access' },
  { id: 'projects', label: 'Projects' },
  { id: 'connectors', label: 'Connectors' },
  { id: 'tools', label: 'Tools' },
  { id: 'oncall', label: 'On-call' },
  { id: 'policy', label: 'Policy' },
];

export function Settings({ onRerunSetup }: { onRerunSetup: () => void }) {
  const [tab, setTab] = useState<Tab>('model');
  return (
    <div class="pad wide" data-testid="settings">
      <div class="row" style="margin-bottom:16px">
        <h2 style="margin:0;font-size:16px;flex:1">Settings</h2>
        <button class="btn" data-testid="rerun-setup" onClick={() => {
          void guard(() => rpc.call('onboarding.reset')).then(() => {
            void refreshOnboarding();
            onRerunSetup();
          });
        }}>Run setup again</button>
      </div>

      <div class="filters" style="margin-bottom:16px">
        {TABS.map((t) => (
          <button class={`f ${tab === t.id ? 'on' : ''}`} key={t.id}
                  data-testid={`settings-tab-${t.id}`} onClick={() => setTab(t.id)}>{t.label}</button>
        ))}
      </div>

      {tab === 'model' ? <ModelTab /> : null}
      {tab === 'projects' ? <ProjectsTab /> : null}
      {tab === 'connectors' ? <Connectors /> : null}
      {tab === 'tools' ? <ToolReview /> : null}
      {tab === 'oncall' ? <OncallTab /> : null}
      {tab === 'policy' ? <PolicyTab /> : null}
    </div>
  );
}

function ModelTab() {
  const onboarding = useStore((s) => s.onboarding);
  const [key, setKey] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; detail: string } | null>(null);

  const apply = async (mode: 'local-claude' | 'api-key') => {
    const r = await guard(() => rpc.call('model.setAuth', { mode, apiKey: key || null }));
    if (r) setMsg({ ok: r.ok, detail: r.detail });
    await refreshOnboarding();
  };

  return (
    <div class="card">
      <h3>Model access</h3>
      <div class="desc">Currently: <strong>{onboarding?.modelAuth ?? 'unset'}</strong></div>
      {msg ? <div class={`banner ${msg.ok ? 'ok' : 'danger'}`} style="margin-top:10px">{msg.detail}</div> : null}
      <label class="field">
        <span>Anthropic API key (leave empty to use this Mac's Claude login)</span>
        <input type="password" value={key} placeholder="sk-ant-…" data-testid="settings-api-key"
               onInput={(e) => setKey((e.target as HTMLInputElement).value)} />
      </label>
      <div class="row">
        <button class="btn" onClick={() => void apply('local-claude')} data-testid="settings-use-local">
          Use this Mac's Claude login
        </button>
        <button class="btn" disabled={!key} onClick={() => void apply('api-key')}
                data-testid="settings-use-key">Validate and save key</button>
      </div>
    </div>
  );
}

function ProjectsTab() {
  const projects = useStore((s) => s.projects);
  const [path, setPath] = useState('');
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { void refreshProjects(); }, []);

  const add = async () => {
    setErr(null);
    try {
      await rpc.call('project.add', { path: path.trim() });
      setPath('');
      await refreshProjects();
    } catch (e) { setErr((e as Error).message); }
  };

  return (
    <div class="card">
      <h3>Projects</h3>
      <label class="field">
        <span>Path to a git repository</span>
        <input type="text" value={path} data-testid="settings-project-path"
               onInput={(e) => setPath((e.target as HTMLInputElement).value)} />
      </label>
      {err ? <div class="banner danger">{err}</div> : null}
      <button class="btn" onClick={() => void add()} disabled={!path.trim()}
              data-testid="settings-project-add">Add</button>
      <table class="grid" style="margin-top:12px">
        <tbody>
          {projects.map((p) => (
            <tr key={p.path}>
              <td>{p.name}</td>
              <td class="mono" style="color:var(--text-faint)">{p.path}</td>
              <td style="width:60px">
                <button class="btn sm ghost"
                        onClick={() => void rpc.call('project.remove', { path: p.path }).then(refreshProjects)}>
                  Remove
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function OncallTab() {
  const status = useStore((s) => s.status);
  const policy = useStore((s) => s.policy);
  const [metrics, setMetrics] = useState<{ total: number; right: number; wrong: number; ungraded: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  const loadMetrics = async () => {
    const m = await guard(() => rpc.call('oncall.metrics'));
    if (m) setMetrics(m);
  };
  useEffect(() => { void loadMetrics(); void refreshPolicy(); }, []);

  const simulate = async (kind: 'code' | 'infra' | 'unsure') => {
    setBusy(true);
    setNote(null);
    const r = await guard(() => rpc.call('oncall.simulateIncident', { kind }));
    setNote(r ? `Demo incident ${r.incidentId} injected. Watch the sidebar.` : null);
    setBusy(false);
    setTimeout(() => void loadMetrics(), 1500);
  };

  return (
    <>
      <div class="card">
        <h3>On-call mode</h3>
        <div class="row" style="margin-top:8px">
          <label class="row" style="cursor:pointer">
            <input type="checkbox" style="width:auto" checked={status?.oncallEnabled ?? false}
                   data-testid="settings-oncall-toggle"
                   onChange={(e) => void guard(() => rpc.call('oncall.setEnabled', {
                     enabled: (e.target as HTMLInputElement).checked })).then(refreshStatus)} />
            <span>Enabled</span>
          </label>
          <span style="width:16px" />
          <label class="row" style="cursor:pointer">
            <input type="checkbox" style="width:auto" checked={policy?.oncall.shadow ?? true}
                   data-testid="settings-shadow-toggle"
                   onChange={(e) => {
                     if (!policy) return;
                     void guard(() => rpc.call('policy.set', {
                       policy: { ...policy, oncall: { ...policy.oncall, shadow: (e.target as HTMLInputElement).checked } },
                     })).then(refreshPolicy);
                   }} />
            <span>Shadow mode (never opens a pull request)</span>
          </label>
        </div>
        {!status?.policyValid ? (
          <div class="banner danger" style="margin-top:10px">
            The policy file is invalid, so on-call cannot run: {status?.policyError}
          </div>
        ) : null}
      </div>

      <div class="card">
        <h3>Try it</h3>
        <div class="desc">Inject a demo incident to see the whole flow without waiting for a real alert.</div>
        <div class="row" style="margin-top:10px">
          <button class="btn" disabled={busy || !status?.oncallEnabled} data-testid="simulate-code"
                  onClick={() => void simulate('code')}>Simulate a code fault</button>
          <button class="btn" disabled={busy || !status?.oncallEnabled} data-testid="simulate-infra"
                  onClick={() => void simulate('infra')}>Simulate an infra fault</button>
          <button class="btn" disabled={busy || !status?.oncallEnabled} data-testid="simulate-unsure"
                  onClick={() => void simulate('unsure')}>Simulate an unclear one</button>
        </div>
        {!status?.oncallEnabled ? <div class="hint">Turn on-call on first.</div> : null}
        {note ? <div class="banner ok" style="margin-top:10px" data-testid="simulate-note">{note}</div> : null}
      </div>

      <div class="card">
        <h3>Classifier accuracy</h3>
        <div class="desc" data-testid="oncall-metrics">
          {metrics
            ? `${metrics.total} triage session(s): ${metrics.right} right, ${metrics.wrong} wrong, ${metrics.ungraded} ungraded.`
            : 'loading…'}
        </div>
        <div class="hint">
          Grade a triage from its session. Shadow mode should stay on until at least 20 incidents
          have been graded.
        </div>
      </div>
    </>
  );
}

function PolicyTab() {
  const policy = useStore((s) => s.policy);
  const status = useStore((s) => s.status);
  const [text, setText] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; detail: string } | null>(null);

  useEffect(() => { void refreshPolicy(); }, []);
  useEffect(() => { if (policy) setText(JSON.stringify(policy, null, 2)); }, [policy]);

  const save = async () => {
    setMsg(null);
    try {
      const parsed = JSON.parse(text) as unknown;
      await rpc.call('policy.set', { policy: parsed as never });
      await refreshPolicy();
      await refreshStatus();
      setMsg({ ok: true, detail: 'Policy saved.' });
    } catch (e) {
      setMsg({ ok: false, detail: (e as Error).message });
    }
  };

  const download = () => {
    const blob = new Blob([text], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'harness-policy.json';
    a.click();
  };

  return (
    <div class="card">
      <h3>Policy</h3>
      <div class="desc">
        One JSON file, so a team can share a standard setup. An invalid file disables on-call.
      </div>
      {!status?.policyValid ? (
        <div class="banner danger" style="margin-top:10px" data-testid="policy-invalid">
          {status?.policyError}
        </div>
      ) : null}
      {msg ? <div class={`banner ${msg.ok ? 'ok' : 'danger'}`} style="margin-top:10px">{msg.detail}</div> : null}
      <textarea rows={22} class="mono" value={text} data-testid="policy-text"
                style="margin-top:10px;font-family:var(--mono);font-size:11.5px"
                onInput={(e) => setText((e.target as HTMLTextAreaElement).value)} />
      <div class="row" style="margin-top:10px">
        <button class="btn primary" onClick={() => void save()} data-testid="policy-save">Save</button>
        <button class="btn" onClick={download} data-testid="policy-export">Export</button>
        <label class="btn" style="cursor:pointer">
          Import
          <input type="file" accept="application/json" style="display:none"
                 onChange={(e) => {
                   const f = (e.target as HTMLInputElement).files?.[0];
                   if (!f) return;
                   void f.text().then(setText);
                 }} />
        </label>
      </div>
    </div>
  );
}
