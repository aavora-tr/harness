import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import type { Session, SessionKind, SessionState, Approval } from '@harness/protocol';
import type { Daemon } from '../core.js';
import type { Mode } from '../policy/engine.js';
import { normalizeCommand } from '../policy/match.js';
import { createRunner, type RunnerHandle } from './runner.js';
import type { FromRunner } from './runner-protocol.js';
import type { AgentMessage, ProviderStartOptions } from './provider.js';
import {
  createWorktree, removeWorktree, worktreeExists, worktreePathFor,
  defaultBranch, slugify, diffSummary, isGitRepo,
} from './worktree.js';
import { conflict, notFound, RpcFailure } from '../handlers.js';
import { ErrorCodes } from '@harness/protocol';

interface Live {
  runner: RunnerHandle;
  /** Permission requests waiting on a human, keyed by approval row id. */
  waiting: Map<number, { reqId: string }>;
  /**
   * What the user allowed for the rest of this session, as grant keys from
   * {@link grantKey}. A Bash grant covers that one command, not the shell:
   * approving `rm -rf build` must not also permit `curl … | sh`.
   */
  sessionAllowed: Set<string>;
  /** Text accumulated for the current assistant message. */
  buffer: string;
  closing: boolean;
  startedAt: number;
  mode: Mode;
}

export interface CreateArgs {
  project: string;
  agent?: string | null;
  branch?: string | null;
  prompt?: string | null;
  kind?: SessionKind;
  title?: string | null;
  incidentId?: string | null;
  systemPromptAppend?: string | null;
  /**
   * Whether this session's inputs are fabricated. It follows the incident that
   * started it, not the kind of session: a triage run off a real Better Stack
   * incident is not a demo, and a demo one must not reach a real model.
   */
  demo?: boolean;
}

export class SessionManager {
  private readonly live = new Map<string, Live>();
  /** Latest slash-command list reported by each session's init message. */
  readonly sdkCommands = new Map<string, string[]>();

  constructor(private readonly d: Daemon) {}

  get activeCount(): number { return this.live.size; }

  /* ----------------------------------------------------------------- */

  async create(args: CreateArgs): Promise<Session> {
    const project = args.project;
    if (!existsSync(project)) throw notFound(`project path does not exist: ${project}`);
    if (!(await isGitRepo(project))) throw new RpcFailure(ErrorCodes.invalidParams, `${project} is not a git repository`);

    const id = randomUUID();
    const kind = args.kind ?? 'interactive';
    const titleSeed = args.title ?? args.prompt ?? kind;
    const branch = args.branch || `harness/${slugify(titleSeed)}-${id.slice(0, 6)}`;

    let worktreePath: string | null = null;
    try {
      const wt = await createWorktree(project, id, branch);
      worktreePath = wt.path;
    } catch (e) {
      throw new RpcFailure(ErrorCodes.internalError, `could not create a worktree: ${(e as Error).message}`);
    }

    const session = this.d.store.insertSession({
      id, kind, projectPath: project, worktreePath, branch,
      agent: args.agent ?? null, state: 'starting',
      title: args.title ?? (args.prompt ? firstLine(args.prompt) : 'New session'),
      incidentId: args.incidentId ?? null,
      demo: args.demo ?? this.d.demoMode,
    });

    this.d.store.appendEvent({
      sessionId: id, source: 'harness', type: 'session.created',
      payload: { project, branch, agent: args.agent ?? null, kind },
    });

    await this.startRunner(session, args.systemPromptAppend ?? null, null);
    this.push(session.id);

    if (args.prompt) await this.send(id, args.prompt);
    return this.d.store.getSession(id)!;
  }

  private async startRunner(
    session: Session, systemPromptAppend: string | null, resume: string | null,
  ): Promise<void> {
    const mode: Mode = session.kind === 'interactive' ? 'interactive' : 'oncall';
    const rules = this.d.policyEngine.sdkRules(mode);
    const oncall = this.d.policyEngine.policy.oncall;

    const opts: ProviderStartOptions = {
      cwd: session.worktreePath ?? session.projectPath,
      agent: session.agent,
      resume,
      maxTurns: mode === 'oncall' ? oncall.maxTurns : null,
      maxBudgetUsd: mode === 'oncall' ? oncall.maxUsdPerIncident : null,
      allowedTools: rules.allowedTools,
      disallowedTools: rules.disallowedTools,
      systemPromptAppend,
      mcpServers: {},
      env: {},
      modelAuth: (this.d.store.get('model_auth') as 'local-claude' | 'api-key' | null) ?? 'local-claude',
      scrubToolResults: mode === 'oncall',
      demo: session.demo,
    };

    const runner = createRunner({ HARNESS_SESSION_ID: session.id });
    const state: Live = {
      runner, waiting: new Map(), sessionAllowed: new Set(),
      buffer: '', closing: false, startedAt: Date.now(), mode,
    };
    this.live.set(session.id, state);

    runner.onMessage((m) => { void this.onRunnerMessage(session.id, m); });
    runner.onExit((code) => {
      // Only this runner's own exit counts. Closing a session kills its child,
      // and that callback can land after the session has been reopened with a
      // fresh runner; without this check the old child's death would wipe the
      // new one and leave a perfectly healthy session marked errored.
      if (this.live.get(session.id) !== state) return;
      this.live.delete(session.id);
      if (!state.closing) {
        this.setState(session.id, 'errored');
        this.event(session.id, 'runner.exited', { code }, 'critical');
        this.notify(session.id, 'errored', 'Session stopped', `The runner exited with code ${code ?? 'unknown'}.`);
      }
    });

    const provider: 'mock' | 'sdk' = this.useMock(session) ? 'mock' : 'sdk';
    runner.send({ t: 'start', opts, provider });
  }

  /** Demo sessions and machines without model auth run the scripted provider. */
  private useMock(session: Session): boolean {
    return this.d.usesMockProvider(session.demo);
  }

  /* ----------------------------------------------------------------- */

  async send(id: string, text: string): Promise<void> {
    const session = this.requireSession(id);
    if (session.terminalHeld) {
      throw conflict('This session is open in a terminal. Close the terminal first.');
    }
    const l = this.live.get(id);
    if (!l) throw conflict('This session is not running. Reopen it first.');

    this.event(id, 'user', { text });
    this.setState(id, 'running');
    l.runner.send({ t: 'prompt', text });
  }

  async interrupt(id: string): Promise<void> {
    const l = this.live.get(id);
    if (!l) throw conflict('This session is not running.');
    l.runner.send({ t: 'interrupt' });
    this.event(id, 'interrupted', {});
  }

  async close(id: string, removeWt: boolean): Promise<Session> {
    const session = this.requireSession(id);
    const l = this.live.get(id);
    if (l) {
      l.closing = true;
      l.runner.send({ t: 'stop' });
      setTimeout(() => l.runner.kill(), 1500).unref();
      this.live.delete(id);
    }
    if (removeWt && session.worktreePath) {
      await removeWorktree(session.projectPath, session.worktreePath);
      this.d.store.updateSession(id, { worktreePath: null });
    }
    // The SDK session id, branch and transcript are kept so reopen can resume.
    this.d.store.updateSession(id, { state: 'archived', closedAt: Date.now() });
    this.event(id, 'session.closed', { removedWorktree: removeWt });
    this.push(id);
    return this.d.store.getSession(id)!;
  }

  async reopen(id: string): Promise<Session> {
    const session = this.requireSession(id);
    if (this.live.has(id)) return session;

    let worktreePath = session.worktreePath;
    if (!worktreePath || !(await worktreeExists(session.projectPath, worktreePath))) {
      const wt = await createWorktree(session.projectPath, id, session.branch ?? `harness/${id.slice(0, 6)}`);
      worktreePath = wt.path;
      this.d.store.updateSession(id, { worktreePath });
    }
    this.d.store.updateSession(id, { state: 'starting', closedAt: null });
    const fresh = this.d.store.getSession(id)!;
    await this.startRunner(fresh, null, fresh.sdkSession);
    this.event(id, 'session.reopened', { resumed: fresh.sdkSession });
    this.push(id);
    return this.d.store.getSession(id)!;
  }

  /* ---------------- terminal lock (ADR-003) ---------------- */

  async holdForTerminal(id: string): Promise<string> {
    const session = this.requireSession(id);
    const l = this.live.get(id);
    if (l) {
      l.closing = true;
      l.runner.send({ t: 'stop' });
      l.runner.kill();
      this.live.delete(id);
    }
    this.d.store.updateSession(id, { terminalHeld: true });
    this.event(id, 'terminal.opened', {});
    this.push(id);
    const resume = session.sdkSession ? `claude --resume ${session.sdkSession}` : 'claude';
    return `cd ${JSON.stringify(session.worktreePath ?? session.projectPath)} && ${resume}`;
  }

  async releaseTerminal(id: string): Promise<void> {
    const session = this.requireSession(id);
    if (!session.terminalHeld) return;
    this.d.store.updateSession(id, { terminalHeld: false });
    this.event(id, 'terminal.closed', {});
    const fresh = this.d.store.getSession(id)!;
    if (fresh.state !== 'archived') {
      await this.startRunner(fresh, null, fresh.sdkSession);
      this.setState(id, 'ready-for-review');
    }
    this.push(id);
  }

  /* ---------------- approvals ---------------- */

  async decide(approvalId: number, decision: 'allow' | 'allow-session' | 'deny'): Promise<void> {
    const approval = this.d.store.getApproval(approvalId);
    if (!approval) throw notFound(`no approval ${approvalId}`);
    if (approval.decision) throw conflict('This approval has already been decided.');

    const l = this.live.get(approval.sessionId);
    const waiting = l?.waiting.get(approvalId);
    const allow = decision !== 'deny';

    const row = this.d.store.decideApproval(approvalId, allow ? 'allow' : 'deny', 'user')!;
    if (decision === 'allow-session' && l) {
      l.sessionAllowed.add(grantKey(approval.tool, approval.input as Record<string, unknown>));
    }

    if (l && waiting) {
      l.waiting.delete(approvalId);
      l.runner.send({
        t: 'permission', reqId: waiting.reqId,
        behavior: allow ? 'allow' : 'deny',
        message: allow ? undefined : 'denied by the user',
      });
    }
    this.d.bus.emit('approval.resolved', { approval: row });
    this.event(approval.sessionId, 'approval.decided', {
      tool: approval.tool, decision: allow ? 'allow' : 'deny',
    });
    if (l && l.waiting.size === 0) this.setState(approval.sessionId, 'running');
    this.d.emitBadge();
  }

  /* ---------------- runner messages ---------------- */

  private async onRunnerMessage(id: string, m: FromRunner): Promise<void> {
    const l = this.live.get(id);
    if (!l || this.d.store.isClosed) return;

    if (m.t === 'fatal') {
      this.event(id, 'error', { message: m.message }, 'critical');
      this.setState(id, 'errored');
      this.notify(id, 'errored', 'Session failed', m.message.slice(0, 160));
      return;
    }
    if (m.t === 'ready') return;

    if (m.t === 'permission.request') {
      await this.onPermissionRequest(id, l, m.reqId, m.tool, m.input);
      return;
    }
    if (m.t === 'msg') this.onAgentMessage(id, l, m.msg);
  }

  private async onPermissionRequest(
    id: string, l: Live, reqId: string, tool: string, input: Record<string, unknown>,
  ): Promise<void> {
    // Remembered for this session only; never widens a deny.
    const decision = this.d.policyEngine.decide(tool, input, l.mode);
    const remembered = l.sessionAllowed.has(grantKey(tool, input))
      && decision.disposition !== 'deny';

    if (decision.disposition === 'allow' || remembered) {
      this.d.store.insertApproval({
        sessionId: id, tool, input,
        rule: remembered
          ? `allowed for the rest of this session by the user`
          : decision.rule,
        decision: 'allow', decidedBy: remembered ? 'user' : 'policy',
      });
      l.runner.send({ t: 'permission', reqId, behavior: 'allow' });
      return;
    }

    if (decision.disposition === 'deny') {
      const row = this.d.store.insertApproval({
        sessionId: id, tool, input, rule: decision.rule,
        decision: 'deny', decidedBy: 'policy',
      });
      l.runner.send({ t: 'permission', reqId, behavior: 'deny', message: decision.rule });
      this.d.bus.emit('approval.resolved', { approval: row });
      this.event(id, 'approval.denied', { tool, rule: decision.rule }, 'warning');
      return;
    }

    // ask -> a human decides.
    const row = this.d.store.insertApproval({ sessionId: id, tool, input, rule: decision.rule });
    l.waiting.set(row.id, { reqId });
    this.d.bus.emit('approval.requested', { approval: row });
    this.setState(id, 'needs-approval');
    this.notify(id, 'needs-approval', 'Approval needed', `${tool} is waiting for your decision.`);
  }

  private onAgentMessage(id: string, l: Live, msg: AgentMessage): void {
    switch (msg.type) {
      case 'init':
        this.d.store.updateSession(id, { sdkSession: msg.sessionId });
        this.sdkCommands.set(id, msg.slashCommands);
        this.event(id, 'init', { model: msg.model, tools: msg.tools, sessionId: msg.sessionId });
        this.d.bus.emit('catalog.changed', { what: 'commands' });
        this.push(id);
        break;

      case 'text':
        if (msg.partial) {
          l.buffer += msg.text;
          // Stream to clients without writing a row per token.
          this.d.bus.emit('event.appended', {
            event: {
              id: -1, sessionId: id, source: 'sdk', type: 'assistant.delta',
              severity: null, occurredAt: Date.now(), url: null,
              payload: { text: msg.text }, demo: false,
            },
          });
        } else {
          const text = (l.buffer + msg.text).trim();
          l.buffer = '';
          if (text) this.event(id, 'assistant', { text });
        }
        break;

      case 'thinking':
        this.event(id, 'thinking', { text: msg.text });
        break;

      case 'tool_use':
        this.event(id, 'tool_use', { id: msg.tool.id, name: msg.tool.name, input: msg.tool.input });
        break;

      case 'tool_result':
        this.event(id, 'tool_result', {
          toolUseId: msg.toolUseId, isError: msg.isError, content: msg.content.slice(0, 20_000),
        }, msg.isError ? 'warning' : null);
        break;

      case 'question':
        this.event(id, 'question', { text: msg.text });
        this.setState(id, 'needs-answer');
        this.notify(id, 'needs-answer', 'The agent has a question', msg.text.slice(0, 160));
        break;

      case 'error':
        this.event(id, 'error', { message: msg.message }, 'critical');
        break;

      case 'result': {
        this.event(id, 'result', {
          subtype: msg.subtype, isError: msg.isError, text: msg.text,
          usdCost: msg.usdCost, numTurns: msg.numTurns,
        }, msg.isError ? 'critical' : null);
        if (msg.isError) {
          this.setState(id, 'errored');
          this.notify(id, 'errored', 'Session errored', msg.text?.slice(0, 160) ?? msg.subtype);
        } else {
          const cur = this.d.store.getSession(id);
          if (cur && cur.state !== 'needs-answer') this.setState(id, 'ready-for-review');
        }
        break;
      }
    }
  }

  /* ---------------- helpers ---------------- */

  async diff(id: string): Promise<{ files: { path: string; added: number; removed: number }[]; patch: string }> {
    const session = this.requireSession(id);
    if (!session.worktreePath || !existsSync(session.worktreePath)) return { files: [], patch: '' };
    return await diffSummary(session.worktreePath);
  }

  requireSession(id: string): Session {
    const s = this.d.store.getSession(id);
    if (!s) throw notFound(`no session ${id}`);
    return s;
  }

  isLive(id: string): boolean { return this.live.has(id); }

  setState(id: string, state: SessionState): void {
    if (this.d.store.isClosed) return;
    const cur = this.d.store.getSession(id);
    if (!cur || cur.state === state) return;
    this.d.store.updateSession(id, { state });
    this.push(id);
    this.d.emitBadge();
  }

  private event(id: string, type: string, payload: unknown, severity: 'info' | 'warning' | 'critical' | null = null): void {
    if (this.d.store.isClosed) return;
    const session = this.d.store.getSession(id);
    const e = this.d.store.appendEvent({
      sessionId: id, source: 'sdk', type, severity, payload, demo: session?.demo ?? false,
    });
    if (e) this.d.bus.emit('event.appended', { event: e });
  }

  private push(id: string): void {
    const s = this.d.store.getSession(id);
    if (s) this.d.bus.emit('session.updated', { session: s });
  }

  private notify(
    id: string, kind: 'needs-approval' | 'needs-answer' | 'errored' | 'oncall',
    title: string, body: string,
  ): void {
    this.d.bus.emit('notify', { title, body, sessionId: id, kind });
  }

  /** Stop every runner, for daemon shutdown. */
  shutdown(): void {
    for (const [, l] of this.live) {
      l.closing = true;
      l.runner.kill();
    }
    this.live.clear();
  }

  async defaultBranchOf(repo: string): Promise<string | null> { return await defaultBranch(repo); }
  worktreePathFor(repo: string, id: string): string { return worktreePathFor(repo, id); }
}

function firstLine(s: string): string {
  const line = s.split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('@@'))[0] ?? s.trim();
  return line.slice(0, 80) || 'New session';
}

export type { Approval };

/**
 * The key an "allow for this session" grant is remembered under.
 *
 * Bash is scoped to the exact command, because the shell is not one capability
 * but every capability: a user approving one command has not approved the rest.
 * Other tools are scoped to the tool, which is what "allow Read for this
 * session" is understood to mean.
 */
function grantKey(tool: string, input: Record<string, unknown> | undefined): string {
  if (tool !== 'Bash') return tool;
  const command = typeof input?.command === 'string' ? input.command : '';
  return `Bash:${normalizeCommand(command)}`;
}
