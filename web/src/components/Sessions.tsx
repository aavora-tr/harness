import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { AgentInfo, Approval, CommandInfo, HarnessEvent, Session } from '@harness/protocol';
import {
  rpc, useStore, get, set, guard, selectSession, refreshSessions,
  relativeTime, STATE_LABEL,
} from '../store.js';

/* ------------------------------------------------------------------ */

export function SessionRow({ s, on, onClick }: { s: Session; on: boolean; onClick: () => void }) {
  return (
    <div class={`srow ${on ? 'on' : ''}`} onClick={onClick} data-testid={`session-row-${s.id}`}
         data-state={s.state}>
      <div class={`dot ${s.state}`} title={STATE_LABEL[s.state]} />
      <div class="t">
        <div class="title">{s.title ?? 'Untitled session'}</div>
        <div class="meta">
          <span>{s.projectPath.split('/').pop()}</span>
          {s.agent ? <span class="chip agent">{s.agent}</span> : null}
          {s.kind !== 'interactive' ? <span class="chip">{s.kind.replace('oncall-', '')}</span> : null}
          {s.demo ? <span class="chip demo">demo</span> : null}
          <span>· {relativeTime(s.createdAt)}</span>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function ToolCall({ use, result }: { use: HarnessEvent; result: HarnessEvent | undefined }) {
  const u = use.payload as { name: string; input: Record<string, unknown> };
  const r = result?.payload as { content: string; isError: boolean } | undefined;
  const inline = u.name === 'Bash'
    ? String(u.input.command ?? '')
    : u.name === 'Write' || u.name === 'Read'
      ? String(u.input.file_path ?? '')
      : JSON.stringify(u.input).slice(0, 120);

  return (
    <details class={`tool ${r?.isError ? 'err' : ''}`} data-testid="tool-call">
      <summary>
        <span class="name">{u.name}</span>
        <span class="inline">{inline}</span>
        {r?.isError ? <span class="badge-err">failed</span> : null}
        {!result ? <span class="chip">running</span> : null}
      </summary>
      <pre>{JSON.stringify(u.input, null, 2)}</pre>
      {r ? <pre style="border-top:1px solid var(--line)">{r.content}</pre> : null}
    </details>
  );
}

function TriageCard({ e }: { e: HarnessEvent }) {
  const t = e.payload as {
    classification: string; confidence: number; summary: string;
    timeline: string[]; evidence: { source: string; url: string | null; excerpt: string }[];
    suspectedCommit?: string | null; nextSteps: string[];
  };
  const tone = t.classification === 'code' ? 'warn' : t.classification === 'infra' ? 'info' : 'danger';
  return (
    <div class={`banner ${tone}`} data-testid="triage-result" style="margin-bottom:14px">
      <div class="row" style="margin-bottom:6px">
        <strong>Triage: {t.classification}</strong>
        <span class="pill info">{Math.round(t.confidence * 100)}% confident</span>
        {t.suspectedCommit ? <span class="chip">{t.suspectedCommit}</span> : null}
      </div>
      <div style="margin-bottom:8px">{t.summary}</div>
      <details>
        <summary style="cursor:pointer;font-size:12px">Timeline, evidence and next steps</summary>
        <ol style="margin:8px 0 8px 18px;padding:0">{t.timeline.map((x) => <li>{x}</li>)}</ol>
        {t.evidence.map((ev) => (
          <div style="margin:6px 0">
            <div style="font-size:11px;color:var(--text-faint)">
              {ev.source}{ev.url ? <> · <a href={ev.url} target="_blank">source</a></> : null}
            </div>
            <pre class="mono" style="margin:2px 0;white-space:pre-wrap;color:var(--text-dim)">{ev.excerpt}</pre>
          </div>
        ))}
        <ul style="margin:8px 0 0 18px;padding:0">{t.nextSteps.map((x) => <li>{x}</li>)}</ul>
      </details>
    </div>
  );
}

function ApprovalCard({ a }: { a: Approval }) {
  const [busy, setBusy] = useState(false);
  const decide = async (decision: 'allow' | 'allow-session' | 'deny') => {
    setBusy(true);
    await guard(() => rpc.call('approval.decide', { approvalId: a.id, decision }));
    setBusy(false);
  };
  const input = JSON.stringify(a.input, null, 2);

  if (a.decision) {
    return (
      <div class="approval resolved" data-testid={`approval-${a.id}`} data-decision={a.decision}>
        <div class="row">
          <span class={`pill ${a.decision}`}>{a.decision}</span>
          <strong style="font-size:12.5px">{a.tool}</strong>
          <span class="spacer" />
          <span style="font-size:11px;color:var(--text-faint)">by {a.decidedBy}</span>
        </div>
        {a.rule ? <div class="rule" style="color:var(--text-faint);background:none;padding:4px 0">{a.rule}</div> : null}
      </div>
    );
  }

  return (
    <div class="approval" data-testid={`approval-${a.id}`} data-decision="pending">
      <h4>Approval needed: {a.tool}</h4>
      <div class="desc" style="font-size:12px;color:var(--text-dim)">
        The agent wants to run this. Nothing happens until you decide.
      </div>
      <div class="rule">{a.rule ?? 'no rule recorded'}</div>
      <pre class="mono" style="background:var(--bg-sunken);padding:8px 10px;border-radius:6px;
           max-height:180px;overflow:auto;white-space:pre-wrap">{input}</pre>
      <div class="row" style="margin-top:10px">
        <button class="btn ok" disabled={busy} onClick={() => void decide('allow')}
                data-testid="approve-allow">Allow</button>
        <button class="btn" disabled={busy} onClick={() => void decide('allow-session')}
                data-testid="approve-session">{a.tool === 'Bash' ? 'Allow this command for the session' : 'Allow for this session'}</button>
        <button class="btn danger" disabled={busy} onClick={() => void decide('deny')}
                data-testid="approve-deny">Deny</button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

export function Thread({ session }: { session: Session }) {
  const events = useStore((s) => s.events[session.id] ?? []);
  const approvals = useStore((s) => s.approvals[session.id] ?? []);
  const streaming = useStore((s) => s.streaming[session.id] ?? '');
  const bottom = useRef<HTMLDivElement>(null);

  useEffect(() => { bottom.current?.scrollIntoView({ block: 'end' }); }, [events.length, streaming]);

  const resultsByToolUse = useMemo(() => {
    const m = new Map<string, HarnessEvent>();
    for (const e of events) {
      if (e.type === 'tool_result') m.set((e.payload as { toolUseId: string }).toolUseId, e);
    }
    return m;
  }, [events]);

  // Approvals appear where they happened, next to their tool call.
  const pendingApprovals = approvals.filter((a) => !a.decision);

  return (
    <div class="thread" data-testid="thread">
      {events.map((e) => {
        switch (e.type) {
          case 'user':
            return (
              <div class="msg user" key={e.id}>
                <div class="who">You</div>
                <div class="bubble">{(e.payload as { text: string }).text}</div>
              </div>
            );
          case 'assistant':
            return (
              <div class="msg assistant" key={e.id} data-testid="assistant-message">
                <div class="who">Agent</div>
                <div class="bubble">{(e.payload as { text: string }).text}</div>
              </div>
            );
          case 'thinking':
            return (
              <div class="msg thinking" key={e.id}>
                <div class="who">Thinking</div>
                <div class="bubble">{(e.payload as { text: string }).text}</div>
              </div>
            );
          case 'tool_use':
            return (
              <ToolCall key={e.id} use={e}
                        result={resultsByToolUse.get((e.payload as { id: string }).id)} />
            );
          case 'question':
            return (
              <div class="banner warn" key={e.id} data-testid="agent-question">
                <strong>The agent asked:</strong> {(e.payload as { text: string }).text}
              </div>
            );
          case 'triage.result':
            return <TriageCard key={e.id} e={e} />;
          case 'oncall.shadow.suppressed':
            return (
              <div class="banner info" key={e.id} data-testid="shadow-note">
                <strong>Shadow mode.</strong> No pull request was opened.
                It would have {(e.payload as { wouldHaveDone: string }).wouldHaveDone}.
              </div>
            );
          case 'oncall.fix.shadow':
            return (
              <div class="banner info" key={e.id} data-testid="shadow-diff">
                <strong>Fix written, not published.</strong>{' '}
                {(e.payload as { files: unknown[] }).files.length} file(s) changed; the diff is stored here.
                <details style="margin-top:6px">
                  <summary style="cursor:pointer">Show the diff</summary>
                  <pre class="mono" style="white-space:pre-wrap;max-height:300px;overflow:auto">
                    {(e.payload as { patch: string }).patch}
                  </pre>
                </details>
              </div>
            );
          case 'oncall.fix.draft_pr':
            return (
              <div class="banner ok" key={e.id} data-testid="draft-pr">
                <strong>Draft pull request opened.</strong>{' '}
                {e.url ? <a href={e.url} target="_blank">{e.url}</a> : null}
              </div>
            );
          case 'error':
            return (
              <div class="banner danger" key={e.id}>
                {(e.payload as { message: string }).message}
              </div>
            );
          case 'result': {
            const r = e.payload as { isError: boolean; subtype: string; usdCost: number | null };
            if (!r.isError) return null;
            return (
              <div class="banner danger" key={e.id} data-testid="result-error">
                The turn ended with <code>{r.subtype}</code>.
              </div>
            );
          }
          default:
            return null;
        }
      })}

      {streaming ? (
        <div class="msg assistant" data-testid="streaming">
          <div class="who">Agent</div>
          <div class="bubble">{streaming}<span class="cursor" /></div>
        </div>
      ) : null}

      {pendingApprovals.map((a) => <ApprovalCard key={a.id} a={a} />)}

      <div ref={bottom} />
    </div>
  );
}

/* ------------------------------------------------------------------ */

type MenuKind = null | 'slash' | 'at';

export function Composer({ session }: { session: Session }) {
  const [text, setText] = useState('');
  const [menu, setMenu] = useState<MenuKind>(null);
  const [items, setItems] = useState<{ name: string; desc: string; hint: string | null }[]>([]);
  const [cursor, setCursor] = useState(0);
  const [hint, setHint] = useState<string | null>(null);
  const ta = useRef<HTMLTextAreaElement>(null);
  const busy = session.state === 'running' || session.state === 'starting';

  const openSlash = async () => {
    const r = await guard(() => rpc.call('catalog.commands', {
      project: session.projectPath, sessionId: session.id,
    }));
    setItems((r?.commands ?? []).map((c: CommandInfo) => ({
      name: c.name, desc: c.description, hint: c.argumentHint,
    })));
    setCursor(0);
    setMenu('slash');
  };

  const openAt = async (query: string) => {
    const r = await guard(() => rpc.call('catalog.files', { sessionId: session.id, query }));
    setItems((r?.files ?? []).map((f: string) => ({ name: f, desc: '', hint: null })));
    setCursor(0);
    setMenu('at');
  };

  const currentToken = (value: string): { kind: MenuKind; query: string } => {
    const upto = value.slice(0, ta.current?.selectionStart ?? value.length);
    const m = /(^|\s)([/@])([^\s]*)$/.exec(upto);
    if (!m) return { kind: null, query: '' };
    return { kind: m[2] === '/' ? 'slash' : 'at', query: m[3] ?? '' };
  };

  const onInput = (e: Event) => {
    const value = (e.target as HTMLTextAreaElement).value;
    setText(value);
    const tok = currentToken(value);
    if (tok.kind === 'slash') void openSlash();
    else if (tok.kind === 'at') void openAt(tok.query);
    else setMenu(null);
  };

  const filtered = useMemo(() => {
    const tok = currentToken(text);
    if (!tok.query) return items.slice(0, 40);
    const q = tok.query.toLowerCase();
    return items.filter((i) => i.name.toLowerCase().includes(q)
      || i.desc.toLowerCase().includes(q)).slice(0, 40);
  }, [items, text]);

  const choose = (item: { name: string; hint: string | null }) => {
    const el = ta.current;
    const pos = el?.selectionStart ?? text.length;
    const before = text.slice(0, pos).replace(/([/@])[^\s]*$/, (_m, sym: string) =>
      `${sym}${item.name}${sym === '/' ? ' ' : ' '}`);
    const next = before + text.slice(pos);
    setText(next);
    setHint(item.hint);
    setMenu(null);
    queueMicrotask(() => { el?.focus(); const p = before.length; el?.setSelectionRange(p, p); });
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (menu) {
      if (e.key === 'ArrowDown') { e.preventDefault(); setCursor((c) => Math.min(c + 1, filtered.length - 1)); return; }
      if (e.key === 'ArrowUp') { e.preventDefault(); setCursor((c) => Math.max(c - 1, 0)); return; }
      if (e.key === 'Escape') { e.preventDefault(); setMenu(null); return; }
      if (e.key === 'Enter' && filtered[cursor]) { e.preventDefault(); choose(filtered[cursor]!); return; }
    }
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey || !e.shiftKey)) {
      e.preventDefault();
      void send();
    }
  };

  const send = async () => {
    const body = text.trim();
    if (!body || busy) return;
    setText('');
    setHint(null);
    await guard(() => rpc.call('session.send', { id: session.id, text: body }));
  };

  return (
    <div class="composer">
      {menu ? (
        <div class="menu" data-testid={`menu-${menu}`}>
          {filtered.length === 0 ? <div class="empty">Nothing matches.</div> : null}
          {filtered.map((i, idx) => (
            <div class={`item ${idx === cursor ? 'on' : ''}`} key={i.name}
                 onMouseDown={(e) => { e.preventDefault(); choose(i); }}
                 data-testid={`menu-item-${i.name}`}>
              <span class="n">{menu === 'slash' ? `/${i.name}` : i.name}</span>
              <span class="d">{i.desc}</span>
            </div>
          ))}
        </div>
      ) : null}
      <textarea
        ref={ta} value={text} onInput={onInput} onKeyDown={onKeyDown}
        placeholder={hint ?? (busy ? 'The agent is working…' : 'Message the agent.  /  for commands,  @  for files')}
        data-testid="composer-input"
      />
      <div class="actions">
        <button class="btn primary" disabled={busy || !text.trim()} onClick={() => void send()}
                data-testid="composer-send">Send</button>
        {busy ? (
          <button class="btn" data-testid="interrupt"
                  onClick={() => void guard(() => rpc.call('session.interrupt', { id: session.id }))}>
            Interrupt
          </button>
        ) : null}
        <span class="spacer" />
        {hint ? <span class="hint">{hint}</span> : null}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

export function DiffAside({ session }: { session: Session }) {
  const [diff, setDiff] = useState<{ files: { path: string; added: number; removed: number }[]; patch: string } | null>(null);

  useEffect(() => {
    let live = true;
    void guard(() => rpc.call('session.diff', { id: session.id })).then((d) => {
      if (live && d) setDiff(d);
    });
    return () => { live = false; };
  }, [session.id, session.state]);

  return (
    <div class="aside" data-testid="diff-aside">
      <h4>Worktree</h4>
      <div class="mono" style="font-size:11px;color:var(--text-faint);word-break:break-all;margin-bottom:10px">
        {session.worktreePath ?? 'removed'}
      </div>
      <h4>Branch</h4>
      <div class="mono" style="font-size:11px;color:var(--text-dim);margin-bottom:14px">{session.branch}</div>
      <h4>Changes</h4>
      {!diff || diff.files.length === 0
        ? <div style="color:var(--text-faint);font-size:12px">Nothing changed yet.</div>
        : diff.files.map((f) => (
          <div class="difffile" key={f.path}>
            <span class="add">+{f.added}</span>
            <span class="del">−{f.removed}</span>
            <span style="color:var(--text-dim);overflow:hidden;text-overflow:ellipsis">{f.path}</span>
          </div>
        ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */

export function NewSessionDialog({ onDone }: { onDone: () => void }) {
  const projects = useStore((s) => s.projects);
  const [project, setProject] = useState(projects[0]?.path ?? '');
  const [agents, setAgents] = useState<AgentInfo[]>([]);
  const [invalid, setInvalid] = useState<{ path: string; reason: string }[]>([]);
  const [agent, setAgent] = useState('');
  const [prompt, setPrompt] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!project) return;
    void guard(() => rpc.call('catalog.agents', { project })).then((r) => {
      if (r) { setAgents(r.agents); setInvalid(r.invalid); }
    });
  }, [project]);

  // The catalog watcher tells us when the folder changed.
  useEffect(() => rpc.on('catalog.changed', () => {
    if (!project) return;
    void guard(() => rpc.call('catalog.agents', { project })).then((r) => {
      if (r) { setAgents(r.agents); setInvalid(r.invalid); }
    });
  }), [project]);

  const create = async () => {
    if (!project) return;
    setBusy(true);
    const r = await guard(() => rpc.call('session.create', {
      project, agent: agent || null, prompt: prompt.trim() || null, kind: 'interactive',
    }));
    setBusy(false);
    if (r) {
      await refreshSessions();
      await selectSession(r.session.id);
      onDone();
    }
  };

  return (
    <div class="pad">
      <h2 style="margin:0 0 4px;font-size:16px">New session</h2>
      <p style="color:var(--text-dim);margin:0 0 18px">
        It gets its own git worktree and branch, so it cannot touch another session's files.
      </p>

      <label class="field">
        <span>Project</span>
        <select value={project} onChange={(e) => setProject((e.target as HTMLSelectElement).value)}
                data-testid="new-project">
          {projects.map((p) => <option value={p.path} key={p.path}>{p.name} — {p.path}</option>)}
        </select>
      </label>

      <label class="field">
        <span>Agent</span>
        <select value={agent} onChange={(e) => setAgent((e.target as HTMLSelectElement).value)}
                data-testid="new-agent">
          <option value="">Claude Agent</option>
          {agents.map((a) => (
            <option value={a.name} key={a.name}>
              {a.name}{a.customPrompt ? ' — custom prompt' : ''}{a.source === 'project' ? ' (project)' : ''}
            </option>
          ))}
        </select>
        <div class="hint">
          {agents.length} agent(s) found in ~/.claude and the project.
          {invalid.length ? ` ${invalid.length} invalid.` : ''}
        </div>
      </label>

      {invalid.length ? (
        <div class="banner warn" data-testid="invalid-agents">
          <strong>Invalid agent files</strong>
          {invalid.map((i) => (
            <div class="mono" style="font-size:11px;margin-top:4px">{i.path}: {i.reason}</div>
          ))}
        </div>
      ) : null}

      <label class="field">
        <span>First message (optional)</span>
        <textarea rows={4} value={prompt} data-testid="new-prompt"
                  onInput={(e) => setPrompt((e.target as HTMLTextAreaElement).value)}
                  placeholder="What should the agent do?" />
      </label>

      <div class="row">
        <button class="btn primary" disabled={busy || !project} onClick={() => void create()}
                data-testid="new-create">Start session</button>
        <button class="btn ghost" onClick={onDone}>Cancel</button>
        {!projects.length ? <span class="hint">Add a project in Settings first.</span> : null}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

export function SessionHeader({ session }: { session: Session }) {
  const [busy, setBusy] = useState(false);

  const close = async (removeWorktree: boolean) => {
    setBusy(true);
    await guard(() => rpc.call('session.close', { id: session.id, removeWorktree }));
    await refreshSessions();
    setBusy(false);
  };
  const reopen = async () => {
    setBusy(true);
    await guard(() => rpc.call('session.reopen', { id: session.id }));
    await refreshSessions();
    setBusy(false);
  };
  const openTerminal = async () => {
    setBusy(true);
    const r = await guard(() => rpc.call('terminal.open', { sessionId: session.id }));
    setBusy(false);
    if (r) {
      set({ error: null });
      alert(`The runner is stopped and the session is open in a terminal:\n\n${r.command}\n\nUse "Return from terminal" when you are done.`);
    }
  };
  const release = async () => {
    setBusy(true);
    await guard(() => rpc.call('terminal.release', { sessionId: session.id }));
    await refreshSessions();
    setBusy(false);
  };

  return (
    <div class="topbar">
      <div class={`dot ${session.state}`} style="width:8px;height:8px;border-radius:50%" />
      <div class="grow">
        <h2 data-testid="session-title">{session.title ?? 'Untitled session'}</h2>
        <div class="sub" data-testid="session-state">
          {STATE_LABEL[session.state]} · {session.projectPath.split('/').pop()} · {session.branch}
        </div>
      </div>
      {session.terminalHeld ? (
        <button class="btn ok" disabled={busy} onClick={() => void release()} data-testid="terminal-release">
          Return from terminal
        </button>
      ) : session.state === 'archived' ? (
        <button class="btn" disabled={busy} onClick={() => void reopen()} data-testid="session-reopen">
          Reopen
        </button>
      ) : (
        <>
          <button class="btn" disabled={busy} onClick={() => void openTerminal()} data-testid="terminal-open">
            Open in terminal
          </button>
          <button class="btn" disabled={busy} onClick={() => void close(false)} data-testid="session-close">
            Close
          </button>
          <button class="btn danger sm" disabled={busy} onClick={() => void close(true)}
                  title="Close and delete the worktree" data-testid="session-close-remove">
            Close + remove worktree
          </button>
        </>
      )}
    </div>
  );
}
