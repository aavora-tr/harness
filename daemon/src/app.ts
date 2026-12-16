import { basename, resolve } from 'node:path';
import { existsSync } from 'node:fs';
import {
  Policy, type IntegrationId, type ModelAuthMode, type OnboardingState,
  type SessionState, DEFAULT_AGENT_LABEL,
} from '@harness/protocol';
import { Daemon, DAEMON_VERSION, type DaemonOptions } from './core.js';
import { Handlers, badParams, notFound, conflict } from './handlers.js';
import { SessionManager } from './sessions/manager.js';
import { IntegrationManager } from './integrations/manager.js';
import { PollerRunner } from './pollers/runner.js';
import { OncallOrchestrator } from './oncall/orchestrator.js';
import { CatalogWatcher } from './discovery/watcher.js';
import { scanAgents, scanCommands, scanFiles } from './discovery/scan.js';
import { runDoctor } from './doctor.js';
import { defaultPolicy } from './policy/engine.js';
import { isGitRepo, defaultBranch } from './sessions/worktree.js';
import { openTerminal } from './terminal.js';

export interface App {
  daemon: Daemon;
  sessions: SessionManager;
  integrations: IntegrationManager;
  pollers: PollerRunner;
  oncall: OncallOrchestrator;
  handlers: Handlers;
  start(): void;
  shutdown(): void;
}

export function createApp(opts: DaemonOptions & { pollIntervalMs?: number } = {}): App {
  const daemon = new Daemon(opts);
  const sessions = new SessionManager(daemon);
  const integrations = new IntegrationManager(daemon);
  const pollers = new PollerRunner(daemon, opts.pollIntervalMs);
  const oncall = new OncallOrchestrator(daemon, sessions, pollers);
  const handlers = new Handlers();

  const watcher = new CatalogWatcher((what) => daemon.bus.emit('catalog.changed', { what }));

  const onboardingState = (): OnboardingState => ({
    complete: daemon.store.getBool('onboarding_complete', false),
    step: (daemon.store.get('onboarding_step') as OnboardingState['step']) ?? 'welcome',
    modelAuth: (daemon.store.get('model_auth') as ModelAuthMode | null) ?? 'unset',
    projectCount: daemon.store.listProjects().length,
    connectedCount: integrations.list().filter((i) => i.status === 'connected' || i.status === 'demo').length,
  });

  /* ---------------- health ---------------- */

  handlers.register('daemon.status', () => ({
    version: DAEMON_VERSION,
    protocolVersion: 1,
    startedAt: daemon.startedAt,
    sessionCount: daemon.store.listSessions(false).length,
    needsActionCount: daemon.store.needsActionCount(),
    oncallEnabled: daemon.oncallEnabled,
    policyValid: daemon.policyEngine.valid,
    policyError: daemon.policyEngine.error,
    demoMode: daemon.demoMode,
  }));

  /* ---------------- sessions ---------------- */

  handlers.register('session.create', async (p) => {
    const a = p as { project: string; agent?: string | null; branch?: string | null;
      prompt?: string | null; kind: 'interactive' | 'oncall-triage' | 'oncall-fix'; title?: string | null };
    const session = await sessions.create({
      project: a.project, agent: a.agent ?? null, branch: a.branch ?? null,
      prompt: a.prompt ?? null, kind: a.kind, title: a.title ?? null,
    });
    return { session };
  });

  handlers.register('session.send', async (p) => {
    const { id, text } = p as { id: string; text: string };
    await sessions.send(id, text);
    return { ok: true };
  });

  handlers.register('session.interrupt', async (p) => {
    await sessions.interrupt((p as { id: string }).id);
    return { ok: true };
  });

  handlers.register('session.close', async (p) => {
    const { id, removeWorktree } = p as { id: string; removeWorktree: boolean };
    return { session: await sessions.close(id, removeWorktree) };
  });

  handlers.register('session.reopen', async (p) => ({
    session: await sessions.reopen((p as { id: string }).id),
  }));

  handlers.register('session.list', (p) => ({
    sessions: daemon.store.listSessions((p as { includeArchived: boolean }).includeArchived),
  }));

  handlers.register('session.get', (p) => ({
    session: sessions.requireSession((p as { id: string }).id),
  }));

  handlers.register('session.history', (p) => {
    const { id, before, limit } = p as { id: string; before?: number | null; limit: number };
    sessions.requireSession(id);
    return {
      events: daemon.store.sessionEvents(id, before ?? null, limit),
      approvals: daemon.store.sessionApprovals(id),
    };
  });

  handlers.register('session.diff', async (p) => await sessions.diff((p as { id: string }).id));

  /* ---------------- approvals ---------------- */

  handlers.register('approval.decide', async (p) => {
    const { approvalId, decision } = p as {
      approvalId: number; decision: 'allow' | 'allow-session' | 'deny';
    };
    await sessions.decide(approvalId, decision);
    return { ok: true };
  });

  handlers.register('approval.pending', () => ({ approvals: daemon.store.pendingApprovals() }));

  /* ---------------- catalog ---------------- */

  handlers.register('catalog.agents', (p) => {
    const { project } = p as { project?: string | null };
    const scan = scanAgents(project ?? null);
    return { agents: scan.agents, invalid: scan.invalid };
  });

  handlers.register('catalog.commands', (p) => {
    const { project, sessionId } = p as { project?: string | null; sessionId?: string | null };
    const scanned = scanCommands(project ?? null);
    const fromSdk = sessionId ? sessions.sdkCommands.get(sessionId) ?? [] : [];

    // The two lists are merged, not swapped: the person's own skills and
    // commands are the reason they opened this menu, and a session reporting
    // its built-ins must not make them disappear. Scanned entries win on name,
    // because they carry the real description and argument hint.
    const byName = new Map(scanned.map((c) => [c.name, c]));
    for (const raw of fromSdk) {
      const name = raw.replace(/^\//, '');
      if (byName.has(name)) continue;
      byName.set(name, {
        name, description: 'Provided by the session', argumentHint: null,
        source: 'sdk' as const,
      });
    }
    // The person's own come first; the session's built-ins sit below them.
    const own = scanned.filter((c) => byName.get(c.name) === c);
    const rest = [...byName.values()].filter((c) => !own.includes(c));
    return { commands: [...own, ...rest] };
  });

  handlers.register('catalog.files', (p) => {
    const { sessionId, query } = p as { sessionId: string; query: string };
    const session = sessions.requireSession(sessionId);
    const root = session.worktreePath ?? session.projectPath;
    return { files: scanFiles(root, query) };
  });

  /* ---------------- projects ---------------- */

  handlers.register('project.add', async (p) => {
    const path = resolve((p as { path: string }).path);
    if (!existsSync(path)) throw notFound(`no such folder: ${path}`);
    if (!(await isGitRepo(path))) throw badParams(`${path} is not a git repository`);
    const project = {
      path, name: basename(path),
      defaultBranch: await defaultBranch(path),
      addedAt: Date.now(),
    };
    daemon.store.addProject(project);
    watcher.start(daemon.store.listProjects().map((x) => x.path));
    return { project };
  });

  handlers.register('project.remove', (p) => {
    daemon.store.removeProject((p as { path: string }).path);
    watcher.start(daemon.store.listProjects().map((x) => x.path));
    return { ok: true };
  });

  handlers.register('project.list', () => ({ projects: daemon.store.listProjects() }));

  /* ---------------- integrations ---------------- */

  handlers.register('integration.list', () => ({ integrations: integrations.list() }));

  handlers.register('integration.connect', async (p) => {
    const { id, method, fields } = p as {
      id: IntegrationId; method: 'oauth' | 'token' | 'cli' | 'profile' | 'demo';
      fields: Record<string, string>;
    };
    return { integration: await integrations.connect(id, method, fields) };
  });

  handlers.register('integration.test', async (p) =>
    await integrations.test((p as { id: IntegrationId }).id));

  handlers.register('integration.disconnect', async (p) => ({
    integration: await integrations.disconnect((p as { id: IntegrationId }).id),
  }));

  handlers.register('integration.skip', async (p) => ({
    integration: await integrations.skip((p as { id: IntegrationId }).id),
  }));

  handlers.register('integration.tools', async (p) => ({
    tools: await integrations.tools((p as { id: IntegrationId }).id),
  }));

  handlers.register('integration.approveTools', async (p) => {
    const { id, tools } = p as {
      id: IntegrationId;
      tools: { name: string; interactive: 'allow' | 'ask' | 'deny'; oncall: 'allow' | 'ask' | 'deny' }[];
    };
    return { tools: await integrations.approveTools(id, tools) };
  });

  /* ---------------- policy ---------------- */

  handlers.register('policy.get', () => ({
    policy: daemon.policyEngine.policy,
    valid: daemon.policyEngine.valid,
    error: daemon.policyEngine.error,
  }));

  handlers.register('policy.set', (p) => {
    const parsed = Policy.safeParse((p as { policy: unknown }).policy);
    if (!parsed.success) throw badParams(`policy is invalid: ${parsed.error.issues[0]?.message}`);
    daemon.setPolicy(parsed.data);
    return { policy: parsed.data };
  });

  /* ---------------- on-call ---------------- */

  handlers.register('oncall.setEnabled', (p) => {
    const { enabled } = p as { enabled: boolean };
    if (enabled && !daemon.policyEngine.valid) {
      throw conflict('The policy file is invalid, so on-call cannot be turned on.');
    }
    daemon.setOncallEnabled(enabled);
    daemon.store.appendEvent({
      sessionId: null, source: 'harness', type: enabled ? 'oncall.enabled' : 'oncall.disabled',
      severity: 'info', payload: { shadow: daemon.policyEngine.policy.oncall.shadow },
    });
    return { enabled: daemon.oncallEnabled };
  });

  handlers.register('oncall.grade', (p) => {
    const { sessionId, grade } = p as { sessionId: string; grade: 'right' | 'wrong' | 'ungraded' };
    sessions.requireSession(sessionId);
    daemon.store.setGrade(sessionId, grade);
    daemon.store.appendEvent({
      sessionId, source: 'harness', type: 'triage.graded', severity: 'info', payload: { grade },
    });
    return { ok: true };
  });

  handlers.register('oncall.metrics', () => daemon.store.gradeCounts());

  handlers.register('oncall.simulateIncident', async (p) => {
    const { kind } = p as { kind: 'code' | 'infra' | 'unsure' };
    if (!daemon.oncallEnabled) throw conflict('Turn on-call mode on first.');
    return { incidentId: await oncall.simulate(kind) };
  });

  /* ---------------- timeline ---------------- */

  handlers.register('timeline.list', (p) => {
    const q = p as {
      sources?: string[] | null; severities?: string[] | null;
      before?: number | null; limit: number;
    };
    return {
      events: daemon.store.timeline({
        sources: (q.sources as never) ?? null,
        severities: (q.severities as never) ?? null,
        before: q.before ?? null,
        limit: q.limit,
      }),
    };
  });

  /* ---------------- doctor and onboarding ---------------- */

  handlers.register('doctor.run', async () => await runDoctor(daemon));

  handlers.register('onboarding.state', () => ({ state: onboardingState() }));

  handlers.register('onboarding.setStep', (p) => {
    daemon.store.set('onboarding_step', (p as { step: string }).step);
    return { state: onboardingState() };
  });

  handlers.register('onboarding.complete', () => {
    daemon.store.setBool('onboarding_complete', true);
    daemon.store.set('onboarding_step', 'done');
    watcher.start(daemon.store.listProjects().map((x) => x.path));
    pollers.start();
    return { state: onboardingState() };
  });

  handlers.register('onboarding.reset', () => {
    daemon.store.setBool('onboarding_complete', false);
    daemon.store.set('onboarding_step', 'welcome');
    return { state: onboardingState() };
  });

  handlers.register('model.setAuth', async (p) => {
    const { mode, apiKey } = p as { mode: ModelAuthMode; apiKey?: string | null };
    if (mode === 'api-key') {
      const key = apiKey?.trim();
      if (!key) throw badParams('no API key was given');
      if (!/^sk-ant-/.test(key)) {
        throw badParams('that does not look like an Anthropic API key (they start sk-ant-)');
      }
      const check = await verifyApiKey(key);
      if (!check.ok) {
        return { mode: 'unset' as ModelAuthMode, ok: false, detail: check.detail };
      }
      await daemon.secrets.set('model.apiKey', key);
      daemon.store.set('model_auth', 'api-key');
      return { mode, ok: true, detail: check.detail };
    }
    if (mode === 'local-claude') {
      await daemon.secrets.remove('model.apiKey');
      daemon.store.set('model_auth', 'local-claude');
      return {
        mode, ok: true,
        detail: 'Sessions will use the Claude account already signed in to Claude Code on this Mac.',
      };
    }
    daemon.store.set('model_auth', 'unset');
    return { mode: 'unset' as ModelAuthMode, ok: true, detail: 'Model access is not configured.' };
  });

  /* ---------------- terminal ---------------- */

  handlers.register('terminal.open', async (p) => {
    const { sessionId } = p as { sessionId: string };
    const command = await sessions.holdForTerminal(sessionId);
    const held = await openTerminal(command);
    return { command, held };
  });

  handlers.register('terminal.release', async (p) => {
    await sessions.releaseTerminal((p as { sessionId: string }).sessionId);
    return { ok: true };
  });

  /* ---------------- lifecycle ---------------- */

  return {
    daemon, sessions, integrations, pollers, oncall, handlers,
    start() {
      watcher.start(daemon.store.listProjects().map((x) => x.path));
      oncall.start();
      if (daemon.store.getBool('onboarding_complete', false)) pollers.start();
      if (!daemon.store.get('policy_seeded')) {
        daemon.store.set('policy_seeded', 'true');
        if (Object.keys(daemon.policyEngine.policy.tools).length === 0) {
          daemon.setPolicy({ ...defaultPolicy(), ...daemon.policyEngine.policy });
        }
      }
    },
    shutdown() {
      watcher.stop();
      pollers.stop();
      oncall.stop();
      sessions.shutdown();
      daemon.close();
    },
  };
}

async function verifyApiKey(key: string): Promise<{ ok: boolean; detail: string }> {
  try {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': key,
        'anthropic-version': '2023-06-01',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        model: 'claude-haiku-4-5', max_tokens: 1,
        messages: [{ role: 'user', content: 'hi' }],
      }),
      signal: AbortSignal.timeout(20_000),
    });
    if (res.ok) return { ok: true, detail: 'The key works. Usage is billed to this key.' };
    if (res.status === 401) return { ok: false, detail: 'The key was rejected (401).' };
    // A 400 still proves the key authenticated.
    if (res.status === 400) return { ok: true, detail: 'The key works. Usage is billed to this key.' };
    return { ok: false, detail: `Anthropic returned ${res.status}.` };
  } catch (e) {
    return { ok: false, detail: `Could not reach the Anthropic API: ${(e as Error).message}` };
  }
}

export { DEFAULT_AGENT_LABEL };
