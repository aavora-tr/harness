import { useEffect, useState } from 'preact/hooks';
import type {
  Approval, DoctorCheck, HarnessEvent, Integration, OnboardingState,
  Policy, ProjectInfo, Session,
} from '@harness/protocol';
import { Rpc, tokenFromUrl, type ConnState } from './rpc.js';

export interface Toast {
  id: number; title: string; body: string; sessionId: string | null;
  kind: 'needs-approval' | 'needs-answer' | 'errored' | 'oncall';
}

export interface State {
  conn: ConnState;
  status: {
    version: string; needsActionCount: number; oncallEnabled: boolean;
    policyValid: boolean; policyError: string | null; demoMode: boolean;
  } | null;
  view: 'sessions' | 'timeline' | 'settings';
  onboarding: OnboardingState | null;
  sessions: Session[];
  selected: string | null;
  events: Record<string, HarnessEvent[]>;
  approvals: Record<string, Approval[]>;
  /** Text streaming in for the session's current assistant message. */
  streaming: Record<string, string>;
  timeline: HarnessEvent[];
  /** False until the first timeline fetch answers, so an empty list is not
   *  reported to the person as "nothing happened". */
  timelineLoaded: boolean;
  projects: ProjectInfo[];
  integrations: Integration[];
  policy: Policy | null;
  doctor: { checks: DoctorCheck[]; ok: boolean } | null;
  toasts: Toast[];
  showArchived: boolean;
  error: string | null;
}

export const rpc = new Rpc(tokenFromUrl());

let state: State = {
  conn: 'connecting',
  status: null,
  view: 'sessions',
  onboarding: null,
  sessions: [],
  selected: null,
  events: {},
  approvals: {},
  streaming: {},
  timeline: [],
  timelineLoaded: false,
  projects: [],
  integrations: [],
  policy: null,
  doctor: null,
  toasts: [],
  showArchived: false,
  error: null,
};

const subs = new Set<() => void>();
let toastSeq = 0;

export function get(): State { return state; }

export function set(patch: Partial<State> | ((s: State) => Partial<State>)): void {
  const next = typeof patch === 'function' ? patch(state) : patch;
  state = { ...state, ...next };
  for (const fn of subs) fn();
}

export function useStore<T>(select: (s: State) => T): T {
  const [, force] = useState(0);
  useEffect(() => {
    const fn = () => force((n) => n + 1);
    subs.add(fn);
    return () => { subs.delete(fn); };
  }, []);
  return select(state);
}

export function toast(t: Omit<Toast, 'id'>): void {
  const id = ++toastSeq;
  set((s) => ({ toasts: [...s.toasts, { ...t, id }] }));
  setTimeout(() => set((s) => ({ toasts: s.toasts.filter((x) => x.id !== id) })), 8000);
}

export function dismissToast(id: number): void {
  set((s) => ({ toasts: s.toasts.filter((x) => x.id !== id) }));
}

export async function guard<T>(fn: () => Promise<T>): Promise<T | null> {
  try {
    const v = await fn();
    set({ error: null });
    return v;
  } catch (e) {
    set({ error: (e as Error).message });
    return null;
  }
}

/* ------------------------------------------------------------------ */
/* loaders                                                             */
/* ------------------------------------------------------------------ */

export async function refreshStatus(): Promise<void> {
  const s = await guard(() => rpc.call('daemon.status'));
  if (s) set({ status: s });
}

export async function refreshSessions(): Promise<void> {
  const r = await guard(() => rpc.call('session.list', { includeArchived: true }));
  if (r) set({ sessions: r.sessions });
}

export async function refreshOnboarding(): Promise<void> {
  const r = await guard(() => rpc.call('onboarding.state'));
  if (r) set({ onboarding: r.state });
}

export async function refreshProjects(): Promise<void> {
  const r = await guard(() => rpc.call('project.list'));
  if (r) set({ projects: r.projects });
}

export async function refreshIntegrations(): Promise<void> {
  const r = await guard(() => rpc.call('integration.list'));
  if (r) set({ integrations: r.integrations });
}

export async function refreshPolicy(): Promise<void> {
  const r = await guard(() => rpc.call('policy.get'));
  if (r) set({ policy: r.policy });
}

export async function refreshTimeline(
  sources?: string[] | null, severities?: string[] | null,
): Promise<void> {
  const r = await guard(() => rpc.call('timeline.list', {
    limit: 200,
    sources: (sources?.length ? sources : null) as never,
    severities: (severities?.length ? severities : null) as never,
  }));
  if (r) set({ timeline: r.events, timelineLoaded: true });
}

export async function loadHistory(id: string): Promise<void> {
  const r = await guard(() => rpc.call('session.history', { id, limit: 400 }));
  if (!r) return;
  set((s) => ({
    events: { ...s.events, [id]: r.events },
    approvals: { ...s.approvals, [id]: r.approvals },
  }));
}

export async function selectSession(id: string | null): Promise<void> {
  set({ selected: id });
  if (id) await loadHistory(id);
}

/* ------------------------------------------------------------------ */
/* live updates                                                        */
/* ------------------------------------------------------------------ */

export function wireNotifications(): void {
  rpc.onState((conn) => {
    set({ conn });
    if (conn === 'open') void bootstrap();
  });

  rpc.on('session.updated', (p: never) => {
    const { session } = p as unknown as { session: Session };
    set((s) => {
      const i = s.sessions.findIndex((x) => x.id === session.id);
      const sessions = i >= 0
        ? s.sessions.map((x) => (x.id === session.id ? session : x))
        : [session, ...s.sessions];
      return { sessions };
    });
    void refreshStatus();
  });

  rpc.on('event.appended', (p: never) => {
    const { event } = p as unknown as { event: HarnessEvent };
    if (event.sessionId && event.type === 'assistant.delta') {
      const text = (event.payload as { text?: string }).text ?? '';
      set((s) => ({
        streaming: { ...s.streaming, [event.sessionId!]: (s.streaming[event.sessionId!] ?? '') + text },
      }));
      return;
    }
    if (event.sessionId) {
      set((s) => {
        const list = s.events[event.sessionId!] ?? [];
        const streaming = { ...s.streaming };
        if (event.type === 'assistant') delete streaming[event.sessionId!];
        return { events: { ...s.events, [event.sessionId!]: [...list, event] }, streaming };
      });
    }
    if (!event.sessionId || event.source !== 'sdk') {
      set((s) => ({ timeline: [event, ...s.timeline].slice(0, 300) }));
    }
  });

  rpc.on('approval.requested', (p: never) => {
    const { approval } = p as unknown as { approval: Approval };
    set((s) => ({
      approvals: {
        ...s.approvals,
        [approval.sessionId]: [...(s.approvals[approval.sessionId] ?? []), approval],
      },
    }));
  });

  rpc.on('approval.resolved', (p: never) => {
    const { approval } = p as unknown as { approval: Approval };
    set((s) => {
      const list = s.approvals[approval.sessionId] ?? [];
      const exists = list.some((a) => a.id === approval.id);
      return {
        approvals: {
          ...s.approvals,
          [approval.sessionId]: exists
            ? list.map((a) => (a.id === approval.id ? approval : a))
            : [...list, approval],
        },
      };
    });
  });

  rpc.on('integration.status', () => { void refreshIntegrations(); });
  rpc.on('badge.changed', () => { void refreshStatus(); });

  rpc.on('notify', (p: never) => {
    const n = p as unknown as Toast;
    toast(n);
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification(n.title, { body: n.body });
    }
  });
}

export async function bootstrap(): Promise<void> {
  await Promise.all([
    refreshStatus(), refreshOnboarding(), refreshSessions(),
    refreshProjects(), refreshIntegrations(), refreshPolicy(),
  ]);
  const s = get();
  if (s.selected) await loadHistory(s.selected);
}

/* ------------------------------------------------------------------ */
/* derived                                                             */
/* ------------------------------------------------------------------ */

const PRIORITY: Record<string, number> = {
  'needs-approval': 0, 'needs-answer': 1, errored: 2, 'ready-for-review': 3,
  running: 4, starting: 5, archived: 6,
};

export function grouped(sessions: Session[], showArchived: boolean): {
  needsAction: Session[]; inProgress: Session[]; archived: Session[];
} {
  const byPriority = (a: Session, b: Session) =>
    (PRIORITY[a.state] ?? 9) - (PRIORITY[b.state] ?? 9) || b.createdAt - a.createdAt;
  return {
    needsAction: sessions.filter((s) => s.group === 'needs-action').sort(byPriority),
    inProgress: sessions.filter((s) => s.group === 'in-progress').sort(byPriority),
    archived: showArchived ? sessions.filter((s) => s.group === 'archived').sort(byPriority) : [],
  };
}

export function relativeTime(ts: number): string {
  const diff = Date.now() - ts;
  const m = Math.round(diff / 60_000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.round(h / 24)}d ago`;
}

export const STATE_LABEL: Record<string, string> = {
  starting: 'Starting',
  running: 'Running',
  'needs-approval': 'Needs approval',
  'needs-answer': 'Needs answer',
  errored: 'Errored',
  'ready-for-review': 'Ready for review',
  archived: 'Archived',
};
