import { render } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import {
  rpc, useStore, set, get, guard, grouped, wireNotifications, bootstrap,
  selectSession, refreshSessions, dismissToast,
} from './store.js';
import {
  SessionRow, Thread, Composer, DiffAside, NewSessionDialog, SessionHeader,
} from './components/Sessions.js';
import { Timeline } from './components/Timeline.js';
import { Settings } from './components/Settings.js';
import { Onboarding } from './components/Onboarding.js';

function Toasts() {
  const toasts = useStore((s) => s.toasts);
  return (
    <div class="toast-wrap">
      {toasts.map((t) => (
        <div class={`toast ${t.kind}`} key={t.id} data-testid="toast"
             onClick={() => {
               dismissToast(t.id);
               if (t.sessionId) { set({ view: 'sessions' }); void selectSession(t.sessionId); }
             }}>
          <div class="t">{t.title}</div>
          <div class="b">{t.body}</div>
        </div>
      ))}
    </div>
  );
}

function Grade({ sessionId }: { sessionId: string }) {
  const [done, setDone] = useState<string | null>(null);
  const grade = async (g: 'right' | 'wrong') => {
    await guard(() => rpc.call('oncall.grade', { sessionId, grade: g }));
    setDone(g);
  };
  return (
    <div class="banner info" style="margin:0 22px 14px" data-testid="grade-bar">
      <div class="row">
        <span style="flex:1">Was this classification right?</span>
        {done ? <span class="pill info" data-testid="grade-done">marked {done}</span> : (
          <>
            <button class="btn sm ok" onClick={() => void grade('right')} data-testid="grade-right">Right</button>
            <button class="btn sm danger" onClick={() => void grade('wrong')} data-testid="grade-wrong">Wrong</button>
          </>
        )}
      </div>
    </div>
  );
}

function Sidebar({ onNew }: { onNew: () => void }) {
  const sessions = useStore((s) => s.sessions);
  const selected = useStore((s) => s.selected);
  const showArchived = useStore((s) => s.showArchived);
  const view = useStore((s) => s.view);
  const status = useStore((s) => s.status);
  const conn = useStore((s) => s.conn);
  const g = grouped(sessions, showArchived);

  return (
    <div class="rail">
      <div class="rail-head">
        <div class="logo">H</div>
        <div class="rail-title">Harness</div>
        <span class="spacer" style="flex:1" />
        <div class={`conn-status ${conn === 'open' ? '' : 'off'}`} data-testid="conn-status">
          <span class="d" />
          {conn === 'open' ? 'Connected' : conn === 'connecting' ? 'Connecting' : 'Offline'}
        </div>
      </div>

      <div class="rail-nav">
        <button class={view === 'sessions' ? 'on' : ''} data-testid="nav-sessions"
                onClick={() => set({ view: 'sessions' })}>
          Sessions
          {status && status.needsActionCount > 0
            ? <span class="chip" style="margin-left:5px;color:var(--danger);border-color:#f0616d55">
                {status.needsActionCount}
              </span>
            : null}
        </button>
        <button class={view === 'timeline' ? 'on' : ''} data-testid="nav-timeline"
                onClick={() => set({ view: 'timeline' })}>Timeline</button>
        <button class={view === 'settings' ? 'on' : ''} data-testid="nav-settings"
                onClick={() => set({ view: 'settings' })}>Settings</button>
      </div>

      <div style="padding:9px 12px">
        <button class="btn primary" style="width:100%;justify-content:center" onClick={onNew}
                data-testid="new-session">New session</button>
      </div>

      <div class="rail-scroll">
        {g.needsAction.length ? (
          <>
            <div class="group-head alert" data-testid="group-needs-action">
              Needs action <span class="count">{g.needsAction.length}</span>
            </div>
            {g.needsAction.map((s) => (
              <SessionRow key={s.id} s={s} on={s.id === selected}
                          onClick={() => void selectSession(s.id)} />
            ))}
          </>
        ) : null}

        {g.inProgress.length ? (
          <>
            <div class="group-head" data-testid="group-in-progress">
              In progress <span class="count">{g.inProgress.length}</span>
            </div>
            {g.inProgress.map((s) => (
              <SessionRow key={s.id} s={s} on={s.id === selected}
                          onClick={() => void selectSession(s.id)} />
            ))}
          </>
        ) : null}

        {!g.needsAction.length && !g.inProgress.length ? (
          <div style="padding:22px 16px;color:var(--text-faint);font-size:12px">
            No open sessions. Start one.
          </div>
        ) : null}

        <div class="group-head" style="cursor:pointer" data-testid="toggle-archived"
             onClick={() => set({ showArchived: !showArchived })}>
          {showArchived ? '▾' : '▸'} Archive
          <span class="count">{sessions.filter((s) => s.group === 'archived').length}</span>
        </div>
        {g.archived.map((s) => (
          <SessionRow key={s.id} s={s} on={s.id === selected}
                      onClick={() => void selectSession(s.id)} />
        ))}
      </div>
    </div>
  );
}

function App() {
  const conn = useStore((s) => s.conn);
  const view = useStore((s) => s.view);
  const onboarding = useStore((s) => s.onboarding);
  const sessions = useStore((s) => s.sessions);
  const selected = useStore((s) => s.selected);
  const status = useStore((s) => s.status);
  const error = useStore((s) => s.error);
  const events = useStore((s) => (s.selected ? s.events[s.selected] ?? [] : []));
  const [creating, setCreating] = useState(false);
  const [forceSetup, setForceSetup] = useState(false);

  useEffect(() => {
    wireNotifications();
    rpc.connect();
    if ('Notification' in window && Notification.permission === 'default') {
      void Notification.requestPermission();
    }
  }, []);

  // The tab title carries the badge, the way the Dock icon does on the Mac.
  useEffect(() => {
    const n = status?.needsActionCount ?? 0;
    document.title = n > 0 ? `(${n}) Harness` : 'Harness';
  }, [status?.needsActionCount]);

  if (conn !== 'open' && !status) {
    return (
      <div class="empty-state" style="padding-top:28vh" data-testid="connecting">
        <h3>{conn === 'closed' ? 'The daemon is not reachable' : 'Connecting to the daemon…'}</h3>
        <div>
          {conn === 'closed'
            ? 'Start it with: node daemon/dist/main.js, then open the URL it prints.'
            : 'One moment.'}
        </div>
      </div>
    );
  }

  if (onboarding && (!onboarding.complete || forceSetup)) {
    return (
      <>
        <Onboarding onFinish={() => { setForceSetup(false); void bootstrap(); }} />
        <Toasts />
      </>
    );
  }

  const session = sessions.find((s) => s.id === selected) ?? null;
  const isTriage = session?.kind === 'oncall-triage'
    && events.some((e) => e.type === 'triage.result');

  return (
    <div class="shell">
      <Sidebar onNew={() => { setCreating(true); set({ selected: null }); }} />
      <div class="main">
        {error ? <div class="banner danger" style="margin:8px 14px 0" data-testid="error">{error}</div> : null}
        {status && !status.policyValid ? (
          <div class="banner danger" style="margin:8px 14px 0" data-testid="policy-banner">
            The policy file is invalid, so on-call is disabled: {status.policyError}
          </div>
        ) : null}

        {view === 'timeline' ? (
          <>
            <div class="topbar"><h2>Timeline</h2></div>
            <div class="body"><Timeline /></div>
          </>
        ) : view === 'settings' ? (
          <>
            <div class="topbar"><h2>Settings</h2></div>
            <div class="body"><Settings onRerunSetup={() => setForceSetup(true)} /></div>
          </>
        ) : creating ? (
          <>
            <div class="topbar"><h2>New session</h2></div>
            <div class="body"><NewSessionDialog onDone={() => setCreating(false)} /></div>
          </>
        ) : session ? (
          <>
            <SessionHeader session={session} />
            <div class="split">
              <div style="display:flex;flex-direction:column;min-height:0">
                <div class="body">
                  {isTriage ? <Grade sessionId={session.id} /> : null}
                  <Thread session={session} />
                </div>
                {session.state !== 'archived' && !session.terminalHeld
                  ? <Composer session={session} />
                  : (
                    <div class="composer" style="color:var(--text-faint);font-size:12px">
                      {session.terminalHeld
                        ? 'This session is being driven from a terminal. Use "Return from terminal" to take it back.'
                        : 'This session is archived. Reopen it to carry on.'}
                    </div>
                  )}
              </div>
              <DiffAside session={session} />
            </div>
          </>
        ) : (
          <>
            <div class="topbar"><h2>Sessions</h2></div>
            <div class="body">
              <div class="empty-state">
                <h3>Nothing selected</h3>
                <div>Pick a session on the left, or start a new one.</div>
              </div>
            </div>
          </>
        )}
      </div>
      <Toasts />
    </div>
  );
}

render(<App />, document.getElementById('root')!);
