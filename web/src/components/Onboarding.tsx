import { useEffect, useState } from 'preact/hooks';
import type { DoctorCheck } from '@harness/protocol';
import {
  rpc, useStore, guard, refreshOnboarding, refreshProjects, refreshPolicy,
  refreshStatus, set,
} from '../store.js';
import { Connectors, ToolReview } from './Connectors.js';

const STEPS = [
  { id: 'welcome', label: 'Welcome' },
  { id: 'doctor', label: 'Check this Mac' },
  { id: 'model', label: 'Model access' },
  { id: 'projects', label: 'Projects' },
  { id: 'connectors', label: 'Connectors' },
  { id: 'tools', label: 'Review tools' },
  { id: 'oncall', label: 'On-call mode' },
  { id: 'done', label: 'Done' },
] as const;

type StepId = (typeof STEPS)[number]['id'];

export function Onboarding({ onFinish }: { onFinish: () => void }) {
  const onboarding = useStore((s) => s.onboarding);
  const [step, setStep] = useState<StepId>((onboarding?.step as StepId) ?? 'welcome');
  const index = STEPS.findIndex((s) => s.id === step);

  const go = async (next: StepId) => {
    setStep(next);
    await guard(() => rpc.call('onboarding.setStep', { step: next }));
  };

  return (
    <div class="onb" data-testid="onboarding" data-step={step}>
      <div class="onb-rail">
        <div class="brand">
          <div class="logo">H</div>
          <strong>Harness</strong>
        </div>
        {STEPS.map((s, i) => (
          <div class={`step ${s.id === step ? 'on' : ''} ${i < index ? 'done' : ''}`}
               key={s.id} onClick={() => void go(s.id)} data-testid={`step-${s.id}`}>
            <div class="num">{i < index ? '✓' : i + 1}</div>
            <div>{s.label}</div>
          </div>
        ))}
      </div>
      <div class="onb-main">
        <div class="onb-inner">
          {step === 'welcome' ? <Welcome onNext={() => void go('doctor')} /> : null}
          {step === 'doctor' ? <Doctor onNext={() => void go('model')} onBack={() => void go('welcome')} /> : null}
          {step === 'model' ? <Model onNext={() => void go('projects')} onBack={() => void go('doctor')} /> : null}
          {step === 'projects' ? <Projects onNext={() => void go('connectors')} onBack={() => void go('model')} /> : null}
          {step === 'connectors' ? (
            <StepShell title="Connectors"
              lede="Connect each service once. Every one can be skipped, or set to demo data so you can try the whole flow with no credentials."
              onNext={() => void go('tools')} onBack={() => void go('projects')}>
              <Connectors />
            </StepShell>
          ) : null}
          {step === 'tools' ? (
            <StepShell title="Review tools"
              lede="Each tool gets a decision for interactive sessions and for on-call. Reads are safe to approve in one click; writes are worth reading one by one; destructive tools are denied everywhere."
              onNext={() => void go('oncall')} onBack={() => void go('connectors')}>
              <ToolReview />
            </StepShell>
          ) : null}
          {step === 'oncall' ? <Oncall onNext={() => void go('done')} onBack={() => void go('tools')} /> : null}
          {step === 'done' ? <Done onFinish={onFinish} /> : null}
        </div>
      </div>
    </div>
  );
}

function StepShell(
  { title, lede, children, onNext, onBack, nextLabel, nextDisabled }: {
    title: string; lede: string; children: unknown;
    onNext: () => void; onBack?: () => void;
    nextLabel?: string; nextDisabled?: boolean;
  },
) {
  return (
    <>
      <h1>{title}</h1>
      <p class="lede">{lede}</p>
      {children}
      <div class="onb-foot">
        {onBack ? <button class="btn ghost" onClick={onBack} data-testid="onb-back">Back</button> : null}
        <span class="spacer" />
        <button class="btn primary" onClick={onNext} disabled={nextDisabled} data-testid="onb-next">
          {nextLabel ?? 'Continue'}
        </button>
      </div>
    </>
  );
}

function Welcome({ onNext }: { onNext: () => void }) {
  return (
    <StepShell title="Harness" onNext={onNext}
      lede="Run many coding agents at once, with you approving what matters. Plus an on-call mode that triages production alerts while you are not watching.">
      <div class="card">
        <h3>What it does</h3>
        <ul style="margin:8px 0 0 18px;padding:0;color:var(--text-dim)">
          <li>Runs each session in its own git worktree, so parallel agents never overwrite each other.</li>
          <li>Shows at a glance which sessions need you and which are working.</li>
          <li>Uses the agents and skills already in your <code>~/.claude</code> folder.</li>
          <li>Turns a production alert into a triage note, or a draft pull request you review.</li>
        </ul>
      </div>
      <div class="card" style="border-color:#4ec98a44">
        <h3>What it never does</h3>
        <ul style="margin:8px 0 0 18px;padding:0;color:var(--text-dim)">
          <li>Merge a pull request, deploy, restart a service, or change cloud or database config.</li>
          <li>Give an unattended session anything but read-only credentials, plus GitHub limited to
              branches and draft pull requests.</li>
          <li>Treat "ask me" as "go ahead" when nobody is watching: in on-call mode, ask means deny.</li>
          <li>Write a secret anywhere but your Keychain, or send one to the model.</li>
        </ul>
      </div>
    </StepShell>
  );
}

function Doctor({ onNext, onBack }: { onNext: () => void; onBack: () => void }) {
  const [res, setRes] = useState<{ checks: DoctorCheck[]; ok: boolean } | null>(null);
  const [busy, setBusy] = useState(true);

  const run = async () => {
    setBusy(true);
    const r = await guard(() => rpc.call('doctor.run'));
    if (r) setRes(r);
    setBusy(false);
  };
  useEffect(() => { void run(); }, []);

  const blocked = res ? res.checks.some((c) => c.blocking && c.status === 'fail') : true;

  return (
    <StepShell title="Check this Mac" onNext={onNext} onBack={onBack} nextDisabled={blocked}
      lede="Harness drives Claude Code under the hood, so a few things need to be present. Warnings are fine to continue past.">
      <div class="card" data-testid="doctor-list">
        {busy && !res ? <div style="color:var(--text-faint)">Checking…</div> : null}
        {res?.checks.map((c) => (
          <div class="check" key={c.id} data-testid={`check-${c.id}`} data-status={c.status}>
            <div class={`ico ${c.status}`}>{c.status === 'pass' ? '✓' : c.status === 'warn' ? '!' : '×'}</div>
            <div style="flex:1">
              <div class="l">{c.label}</div>
              <div class="d">{c.detail}</div>
              {c.fix ? <div class="f">Fix: {c.fix}</div> : null}
            </div>
          </div>
        ))}
        <div class="row" style="margin-top:10px">
          <button class="btn sm" onClick={() => void run()} disabled={busy} data-testid="doctor-rerun">
            Run again
          </button>
          {blocked && res ? (
            <span class="hint" style="color:var(--danger)">
              A required check failed. Fix it, then run again.
            </span>
          ) : null}
        </div>
      </div>
    </StepShell>
  );
}

function Model({ onNext, onBack }: { onNext: () => void; onBack: () => void }) {
  const onboarding = useStore((s) => s.onboarding);
  const [mode, setMode] = useState<'local-claude' | 'api-key'>(
    onboarding?.modelAuth === 'api-key' ? 'api-key' : 'local-claude');
  const [key, setKey] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; detail: string } | null>(null);

  const save = async () => {
    setBusy(true);
    const r = await guard(() => rpc.call('model.setAuth', { mode, apiKey: key || null }));
    if (r) setResult({ ok: r.ok, detail: r.detail });
    await refreshOnboarding();
    setBusy(false);
  };

  return (
    <StepShell title="Model access" onNext={onNext} onBack={onBack}
      nextDisabled={onboarding?.modelAuth === 'unset' && !result?.ok}
      lede="How should sessions reach Claude?">
      <div class="card" style={mode === 'local-claude' ? 'border-color:var(--accent)' : ''}>
        <label class="row" style="align-items:flex-start;cursor:pointer">
          <input type="radio" name="auth" style="width:auto;margin-top:3px"
                 checked={mode === 'local-claude'} data-testid="auth-local"
                 onChange={() => setMode('local-claude')} />
          <div>
            <h3>Use the Claude account on this Mac</h3>
            <div class="desc">
              Sessions inherit whatever account Claude Code is already signed in to. No key to paste,
              and usage goes through your existing subscription.
            </div>
            <div class="hint">
              Note: Anthropic's SDK guidance asks third-party products to authenticate with an API key
              rather than offer claude.ai sign-in. That rule is about redistributing a product; this is
              your own machine driving your own login.
            </div>
          </div>
        </label>
      </div>

      <div class="card" style={mode === 'api-key' ? 'border-color:var(--accent)' : ''}>
        <label class="row" style="align-items:flex-start;cursor:pointer">
          <input type="radio" name="auth" style="width:auto;margin-top:3px"
                 checked={mode === 'api-key'} data-testid="auth-key"
                 onChange={() => setMode('api-key')} />
          <div style="flex:1">
            <h3>Use an Anthropic API key</h3>
            <div class="desc">Usage is billed to this key, pay as you go. Stored in your Keychain.</div>
            {mode === 'api-key' ? (
              <label class="field">
                <span>API key</span>
                <input type="password" value={key} placeholder="sk-ant-…" data-testid="api-key-input"
                       onInput={(e) => setKey((e.target as HTMLInputElement).value)} />
              </label>
            ) : null}
          </div>
        </label>
      </div>

      {result ? (
        <div class={`banner ${result.ok ? 'ok' : 'danger'}`} data-testid="model-result">{result.detail}</div>
      ) : null}

      <div class="row">
        <button class="btn" onClick={() => void save()} disabled={busy} data-testid="model-save">
          {mode === 'api-key' ? 'Validate and save' : 'Use this Mac’s Claude login'}
        </button>
        <span class="hint">Current: {onboarding?.modelAuth ?? 'unset'}</span>
      </div>
    </StepShell>
  );
}

function Projects({ onNext, onBack }: { onNext: () => void; onBack: () => void }) {
  const projects = useStore((s) => s.projects);
  const [path, setPath] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => { void refreshProjects(); }, []);

  const add = async () => {
    setBusy(true);
    setErr(null);
    try {
      await rpc.call('project.add', { path: path.trim() });
      setPath('');
      await refreshProjects();
    } catch (e) {
      setErr((e as Error).message);
    }
    setBusy(false);
  };

  return (
    <StepShell title="Projects" onNext={onNext} onBack={onBack} nextDisabled={projects.length === 0}
      lede="Add at least one git repository. Each session gets its own worktree inside it, under .harness/, which is added to the repo's exclude file.">
      <div class="card">
        <label class="field">
          <span>Path to a git repository</span>
          <input type="text" value={path} placeholder="/Users/you/code/api" data-testid="project-path"
                 onInput={(e) => setPath((e.target as HTMLInputElement).value)}
                 onKeyDown={(e) => { if (e.key === 'Enter') void add(); }} />
        </label>
        {err ? <div class="banner danger" data-testid="project-error">{err}</div> : null}
        <button class="btn" onClick={() => void add()} disabled={busy || !path.trim()}
                data-testid="project-add">Add project</button>
      </div>

      {projects.map((p) => (
        <div class="card" key={p.path} data-testid={`project-${p.name}`}>
          <div class="row">
            <div style="flex:1">
              <h3>{p.name}</h3>
              <div class="desc mono" style="font-size:11.5px">{p.path}</div>
              <div class="hint">default branch: {p.defaultBranch ?? 'unknown'}</div>
            </div>
            <button class="btn sm ghost" data-testid={`project-remove-${p.name}`}
                    onClick={() => void rpc.call('project.remove', { path: p.path }).then(refreshProjects)}>
              Remove
            </button>
          </div>
        </div>
      ))}
    </StepShell>
  );
}

function Oncall({ onNext, onBack }: { onNext: () => void; onBack: () => void }) {
  const policy = useStore((s) => s.policy);
  const status = useStore((s) => s.status);
  const integrations = useStore((s) => s.integrations);
  const [busy, setBusy] = useState(false);
  // Optimistic overrides: a toggle must flip under the pointer, not a round-trip later.
  // Cleared once the authoritative value has been refetched (or reverted on failure).
  const [shadowOverride, setShadowOverride] = useState<boolean | null>(null);
  const [oncallOverride, setOncallOverride] = useState<boolean | null>(null);

  useEffect(() => { void refreshPolicy(); }, []);

  const readonlyCreds = integrations.filter((i) =>
    (i.status === 'connected' || i.status === 'demo') && i.readonly);
  const writeCreds = integrations.filter((i) =>
    (i.status === 'connected' || i.status === 'demo') && !i.readonly);

  const savePolicy = async (patch: Partial<NonNullable<typeof policy>['oncall']>) => {
    if (!policy) return;
    setBusy(true);
    const ok = await guard(() => rpc.call('policy.set', {
      policy: { ...policy, oncall: { ...policy.oncall, ...patch } },
    }));
    await refreshPolicy();
    setBusy(false);
    if (ok === null) setShadowOverride(null); // failed: fall back to server truth
    return ok;
  };

  const setShadow = async (shadow: boolean) => {
    setShadowOverride(shadow);
    const ok = await savePolicy({ shadow });
    if (ok !== null) setShadowOverride(null);
  };

  const toggle = async (enabled: boolean) => {
    setOncallOverride(enabled);
    setBusy(true);
    const ok = await guard(() => rpc.call('oncall.setEnabled', { enabled }));
    await refreshStatus();
    setBusy(false);
    setOncallOverride(null); // on success the refreshed status already agrees
    if (ok === null) setOncallOverride(null);
  };

  return (
    <StepShell title="On-call mode" onNext={onNext} onBack={onBack} nextLabel="Continue"
      lede="When a Better Stack incident opens, Harness can triage it unattended and leave you a note, or a draft pull request you review.">
      <div class="card">
        <h3>What an on-call session may use</h3>
        <div class="desc" style="margin-top:6px">Read-only credentials:</div>
        <div class="row wrap" style="margin-top:4px">
          {readonlyCreds.length === 0 ? <span class="hint">none yet</span>
            : readonlyCreds.map((i) => <span class="chip" key={i.id}>{i.label}</span>)}
        </div>
        {writeCreds.length ? (
          <div class="banner warn" style="margin-top:10px" data-testid="write-creds-warning">
            Not read-only, so on-call will not use them: {writeCreds.map((i) => i.label).join(', ')}.
            GitHub is the exception: it may push a branch and open a draft pull request, nothing else.
          </div>
        ) : null}
        <div class="hint" style="margin-top:8px">
          Every "ask" rule becomes a deny. Tool results are scrubbed of secrets before the model sees them.
        </div>
      </div>

      <div class="card">
        <h3>Caps per incident</h3>
        <div class="row wrap" style="margin-top:8px">
          <label class="field" style="flex:1;min-width:120px">
            <span>Max spend (USD)</span>
            <input type="text" value={String(policy?.oncall.maxUsdPerIncident ?? 5)}
                   data-testid="cap-usd"
                   onChange={(e) => void savePolicy({
                     maxUsdPerIncident: Number((e.target as HTMLInputElement).value) || 5 })} />
          </label>
          <label class="field" style="flex:1;min-width:120px">
            <span>Max turns</span>
            <input type="text" value={String(policy?.oncall.maxTurns ?? 60)} data-testid="cap-turns"
                   onChange={(e) => void savePolicy({
                     maxTurns: Number((e.target as HTMLInputElement).value) || 60 })} />
          </label>
          <label class="field" style="flex:1;min-width:120px">
            <span>Max minutes</span>
            <input type="text" value={String(policy?.oncall.maxMinutes ?? 20)} data-testid="cap-minutes"
                   onChange={(e) => void savePolicy({
                     maxMinutes: Number((e.target as HTMLInputElement).value) || 20 })} />
          </label>
        </div>
      </div>

      <div class="card">
        <label class="row" style="cursor:pointer">
          <input type="checkbox" style="width:auto"
                 checked={shadowOverride ?? policy?.oncall.shadow ?? true}
                 data-testid="shadow-toggle" disabled={busy}
                 onChange={(e) => void setShadow((e.target as HTMLInputElement).checked)} />
          <div>
            <strong>Shadow mode</strong>
            <div class="desc">
              Triage runs and notifies you, but no draft pull request is ever opened; the diff is stored
              instead. Leave this on until the classifier has been checked against at least 20 real incidents.
            </div>
          </div>
        </label>
        <hr style="border:0;border-top:1px solid var(--line);margin:12px 0" />
        <label class="row" style="cursor:pointer">
          <input type="checkbox" style="width:auto"
                 checked={oncallOverride ?? status?.oncallEnabled ?? false}
                 data-testid="oncall-toggle" disabled={busy}
                 onChange={(e) => void toggle((e.target as HTMLInputElement).checked)} />
          <div>
            <strong>Turn on-call mode on</strong>
            <div class="desc">Off by default.</div>
            <div class="hint">
              It only runs while this Mac is awake and the daemon is running. Nothing is detected while
              it is asleep.
            </div>
          </div>
        </label>
      </div>
    </StepShell>
  );
}

function Done({ onFinish }: { onFinish: () => void }) {
  const integrations = useStore((s) => s.integrations);
  const projects = useStore((s) => s.projects);
  const onboarding = useStore((s) => s.onboarding);
  const status = useStore((s) => s.status);

  const finish = async () => {
    await guard(() => rpc.call('onboarding.complete'));
    await refreshOnboarding();
    set({ view: 'sessions' });
    onFinish();
  };

  const by = (want: string[]) => integrations.filter((i) => want.includes(i.status));

  return (
    <>
      <h1>You are set up</h1>
      <p class="lede">Here is where things stand. You can change any of it later in Settings.</p>

      <div class="card">
        <h3>Model access</h3>
        <div class="desc">
          {onboarding?.modelAuth === 'local-claude'
            ? 'Using the Claude account signed in on this Mac.'
            : onboarding?.modelAuth === 'api-key' ? 'Using an Anthropic API key from your Keychain.'
              : 'Not configured — sessions will run the scripted demo agent.'}
        </div>
      </div>

      <div class="card">
        <h3>Projects</h3>
        <div class="desc">{projects.map((p) => p.name).join(', ') || 'none'}</div>
      </div>

      <div class="card">
        <h3>Connectors</h3>
        <div class="desc">
          Connected: {by(['connected']).map((i) => i.label).join(', ') || 'none'}<br />
          Demo data: {by(['demo']).map((i) => i.label).join(', ') || 'none'}<br />
          Skipped: {by(['skipped', 'disconnected']).map((i) => i.label).join(', ') || 'none'}
        </div>
      </div>

      <div class="card">
        <h3>On-call</h3>
        <div class="desc">
          {status?.oncallEnabled ? 'On' : 'Off'} · shadow mode keeps it to notifications only.
        </div>
      </div>

      <div class="onb-foot">
        <span class="spacer" />
        <button class="btn primary" onClick={() => void finish()} data-testid="onb-finish">
          Start your first session
        </button>
      </div>
    </>
  );
}
