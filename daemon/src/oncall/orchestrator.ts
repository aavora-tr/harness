import { TriageResult, type Session, type TriageResult as TriageResultType } from '@harness/protocol';
import type { Daemon } from '../core.js';
import type { SessionManager } from '../sessions/manager.js';
import type { PollerRunner } from '../pollers/runner.js';
import type { PolledEvent } from '../pollers/base.js';
import { triageSystemPrompt, fixSystemPrompt, extractJsonBlock } from './prompts.js';
import { commitAll, diffSummary } from '../sessions/worktree.js';
import { GH_ENV } from '../integrations/providers.js';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const exec = promisify(execFile);

/** Repeats of the same monitor inside this window are one run. */
export const DEDUPE_WINDOW_MS = 15 * 60_000;

export class OncallOrchestrator {
  private unsubscribe: (() => void) | null = null;

  constructor(
    private readonly d: Daemon,
    private readonly sessions: SessionManager,
    private readonly pollers: PollerRunner,
  ) {}

  start(): void {
    this.pollers.setIncidentHandler((e) => this.onIncident(e));
    this.unsubscribe = this.d.bus.on('session.updated', ({ session }) => {
      void this.onSessionUpdated(session);
    });
  }

  stop(): void {
    this.unsubscribe?.();
    this.unsubscribe = null;
  }

  private get shadow(): boolean { return this.d.policyEngine.policy.oncall.shadow; }

  private oncallProject(): string | null {
    const configured = this.d.store.get('oncall_project');
    if (configured) return configured;
    return this.d.store.listProjects()[0]?.path ?? null;
  }

  /** A new incident becomes at most one triage session. */
  async onIncident(e: PolledEvent): Promise<void> {
    if (!this.d.oncallEnabled) return;

    const payload = e.payload as {
      id?: string; monitorId?: string; monitorName?: string; cause?: string;
      startedAt?: number; expect?: 'code' | 'infra' | 'unsure';
    };
    const incidentId = payload.id ?? e.dedupeKey;
    const monitorKey = payload.monitorId ?? payload.monitorName ?? incidentId;

    if (!this.d.store.claimIncident(incidentId, monitorKey, DEDUPE_WINDOW_MS)) {
      this.d.log.info({ incidentId, monitorKey }, 'incident skipped: already handled or a repeat');
      this.d.store.appendEvent({
        sessionId: null, source: 'harness', type: 'incident.deduped',
        severity: 'info', payload: { incidentId, monitorKey }, demo: true,
      });
      return;
    }

    const project = this.oncallProject();
    if (!project) {
      this.d.log.warn('on-call is enabled but no project is configured');
      return;
    }

    const prompt = this.buildTriagePrompt(incidentId, payload, e.demo === true);
    const session = await this.sessions.create({
      project,
      demo: e.demo === true,
      kind: 'oncall-triage',
      title: `Triage: ${payload.monitorName ?? incidentId}`,
      incidentId,
      systemPromptAppend: triageSystemPrompt({
        incidentId,
        monitorName: payload.monitorName ?? 'unknown monitor',
        cause: payload.cause ?? '',
        startedAt: payload.startedAt ?? e.occurredAt,
        logGroups: this.d.policyEngine.policy.oncall.logGroups,
      }),
      prompt,
    });

    this.d.store.linkIncidentSession(incidentId, session.id);
    this.d.store.appendEvent({
      sessionId: session.id, source: 'harness', type: 'oncall.triage.started',
      severity: 'info', url: e.url, payload: { incidentId, monitorKey }, demo: true,
    });
  }

  private buildTriagePrompt(
    incidentId: string,
    payload: { monitorName?: string; cause?: string; expect?: 'code' | 'infra' | 'unsure' },
    demo: boolean,
  ): string {
    const prose = `Triage incident ${incidentId} on ${payload.monitorName ?? 'the monitor'}: ${payload.cause ?? ''}`;
    // The scripted provider needs a directive; the real SDK gets prose only.
    const usingMock = this.d.usesMockProvider(demo);
    return usingMock
      ? `${prose}\n@@triage incident=${incidentId} expect=${payload.expect ?? 'unsure'}`
      : prose;
  }

  /* ---------------- results ---------------- */

  private async onSessionUpdated(session: Session): Promise<void> {
    if (session.kind === 'oncall-triage'
      && (session.state === 'ready-for-review' || session.state === 'errored')) {
      if (this.d.store.get(`triage.${session.id}.handled`) === 'true') return;
      this.d.store.set(`triage.${session.id}.handled`, 'true');
      await this.handleTriageFinished(session);
    }
    if (session.kind === 'oncall-fix' && session.state === 'ready-for-review') {
      if (this.d.store.get(`fix.${session.id}.handled`) === 'true') return;
      this.d.store.set(`fix.${session.id}.handled`, 'true');
      await this.handleFixFinished(session);
    }
  }

  private async handleTriageFinished(session: Session): Promise<void> {
    const parsed = this.readTriageResult(session.id);

    if (!parsed) {
      this.d.store.appendEvent({
        sessionId: session.id, source: 'harness', type: 'oncall.triage.unparsable',
        severity: 'warning',
        payload: { reason: 'the session produced no valid triage json' }, demo: true,
      });
      this.sessions.setState(session.id, 'errored');
      this.notify(session.id, 'Triage could not be read',
        'The session finished without a usable result. Open it to see what happened.');
      return;
    }

    this.d.store.appendEvent({
      sessionId: session.id, source: 'harness', type: 'triage.result',
      severity: parsed.classification === 'unsure' ? 'warning' : 'info',
      payload: parsed as unknown as Record<string, unknown>, demo: true,
    });

    const incidentId = session.incidentId ?? 'unknown';

    if (parsed.classification === 'infra') {
      this.d.store.appendEvent({
        sessionId: session.id, source: 'harness', type: 'oncall.note',
        severity: 'info',
        payload: {
          incidentId, kind: 'infra', summary: parsed.summary,
          timeline: parsed.timeline, evidence: parsed.evidence, nextSteps: parsed.nextSteps,
        },
        demo: true,
      });
      this.sessions.setState(session.id, 'ready-for-review');
      this.notify(session.id, 'Infrastructure triage note ready',
        `${parsed.summary.slice(0, 140)}`);
      return;
    }

    if (parsed.classification === 'unsure') {
      this.sessions.setState(session.id, 'needs-answer');
      this.notify(session.id, 'Triage needs a human',
        'The evidence did not settle whether this is code or infrastructure.');
      return;
    }

    // code
    if (this.shadow) {
      this.d.store.appendEvent({
        sessionId: session.id, source: 'harness', type: 'oncall.shadow.suppressed',
        severity: 'info',
        payload: {
          incidentId,
          wouldHaveDone: 'open a draft pull request with a fix and a test',
          summary: parsed.summary,
        },
        demo: true,
      });
      this.sessions.setState(session.id, 'ready-for-review');
      this.notify(session.id, 'Code fault found (shadow mode)',
        'Shadow mode is on, so no pull request was opened. The diff is stored on the fix session.');
    }
    await this.spawnFix(session, parsed);
  }

  /** Reads the structured result out of the session's assistant messages. */
  readTriageResult(sessionId: string): TriageResultType | null {
    const events = this.d.store.sessionEvents(sessionId, null, 300);
    for (const e of [...events].reverse()) {
      if (e.type !== 'assistant') continue;
      const text = (e.payload as { text?: string }).text ?? '';
      const json = extractJsonBlock(text);
      if (!json) continue;
      const parsed = TriageResult.safeParse(json);
      if (parsed.success) return parsed.data;
    }
    return null;
  }

  private async spawnFix(triage: Session, result: TriageResultType): Promise<void> {
    const project = triage.projectPath;
    const incidentId = triage.incidentId ?? 'unknown';

    const usingMock = this.d.usesMockProvider(triage.demo);
    const prompt = usingMock
      ? `Write a fix and a test for incident ${incidentId}.\n@@fix incident=${incidentId}`
      : `Write the smallest fix and a test for incident ${incidentId}. ${result.summary}`;

    const fix = await this.sessions.create({
      project,
      demo: triage.demo,
      kind: 'oncall-fix',
      title: `Fix: ${triage.title ?? incidentId}`,
      incidentId,
      systemPromptAppend: fixSystemPrompt({
        incidentId, summary: result.summary, suspectedCommit: result.suspectedCommit ?? null,
      }),
      prompt,
    });

    this.d.store.appendEvent({
      sessionId: fix.id, source: 'harness', type: 'oncall.fix.started',
      severity: 'info', payload: { incidentId, triageSession: triage.id }, demo: true,
    });
  }

  private async handleFixFinished(session: Session): Promise<void> {
    const incidentId = session.incidentId ?? 'unknown';
    const diff = session.worktreePath ? await diffSummary(session.worktreePath) : { files: [], patch: '' };

    if (this.shadow) {
      // Shadow mode: keep the diff, never open the pull request.
      this.d.store.appendEvent({
        sessionId: session.id, source: 'harness', type: 'oncall.fix.shadow',
        severity: 'info',
        payload: {
          incidentId,
          files: diff.files,
          patch: diff.patch.slice(0, 50_000),
          note: 'Shadow mode is on, so no draft pull request was opened.',
        },
        demo: true,
      });
      this.sessions.setState(session.id, 'ready-for-review');
      this.notify(session.id, 'Fix ready for review (shadow mode)',
        `${diff.files.length} file(s) changed. No pull request was opened.`);
      return;
    }

    const pr = await this.openDraftPr(session, incidentId);
    this.d.store.appendEvent({
      sessionId: session.id, source: 'harness',
      type: pr.ok ? 'oncall.fix.draft_pr' : 'oncall.fix.pr_failed',
      severity: pr.ok ? 'info' : 'warning',
      url: pr.url, payload: { incidentId, files: diff.files, detail: pr.detail }, demo: true,
    });
    this.sessions.setState(session.id, pr.ok ? 'ready-for-review' : 'errored');
    this.notify(session.id, pr.ok ? 'Draft pull request opened' : 'Could not open the pull request',
      pr.detail);
  }

  /**
   * The only write the harness ever makes outside this machine, and it is
   * always a draft (safety invariant 1).
   */
  private async openDraftPr(
    session: Session, incidentId: string,
  ): Promise<{ ok: boolean; url: string | null; detail: string }> {
    const worktree = session.worktreePath;
    const branch = session.branch;
    if (!worktree || !branch) return { ok: false, url: null, detail: 'the session has no worktree' };

    const sha = await commitAll(worktree, `Fix for incident ${incidentId}`);
    if (!sha) return { ok: false, url: null, detail: 'nothing was changed, so there is nothing to open' };

    try {
      await exec('git', ['push', '-u', 'origin', branch], { cwd: worktree });
    } catch (e) {
      return { ok: false, url: null, detail: `push failed: ${(e as Error).message}` };
    }
    // `--draft`, `--title`, `--body` and `--head` are all documented flags of
    // `gh pr create`, which prints the pull request's URL on success. Supplying
    // the title, body and head is what keeps it from prompting; GH_PROMPT_DISABLED
    // is the belt to that braces, because on-call runs unattended.
    const args = [
      'pr', 'create', '--draft',
      '--title', `Fix for incident ${incidentId}`,
      '--body', `Automated triage fix for incident ${incidentId}.\n\nOpened by Harness in on-call mode. Review before merging.`,
      '--head', branch,
    ];
    // The REST API requires a base branch; gh fills it from the `gh-merge-base`
    // branch config and then the repository's default branch. Naming it makes
    // the target of an unattended pull request something this code decided
    // rather than something it inherited.
    const base = await defaultBranch(worktree);
    if (base) args.push('--base', base);
    try {
      const { stdout } = await exec('gh', args, { cwd: worktree, env: { ...process.env, ...GH_ENV } });
      const url = stdout.trim().split('\n').pop() ?? null;
      return { ok: true, url, detail: `draft pull request opened: ${url}` };
    } catch (e) {
      return { ok: false, url: null, detail: `gh pr create failed: ${(e as Error).message}` };
    }
  }

  private notify(sessionId: string, title: string, body: string): void {
    this.d.bus.emit('notify', { title, body, sessionId, kind: 'oncall' });
  }

  /** Test affordance: push a demo incident straight into the handler. */
  async simulate(kind: 'code' | 'infra' | 'unsure'): Promise<string> {
    const { demoIncidents } = await import('../integrations/mock/fixtures.js');
    const template = demoIncidents().find((i) => i.expect === kind) ?? demoIncidents()[0]!;
    const incidentId = `${template.id}-${Date.now().toString(36)}`;
    await this.onIncident({
      type: 'incident.created',
      severity: template.severity,
      occurredAt: Date.now(),
      url: template.url,
      payload: { ...template, id: incidentId, monitorId: `${template.monitorId}-${incidentId}` },
      dedupeKey: incidentId,
      // A simulated incident is fabricated by definition: it must never send a
      // real model after evidence that does not exist.
      demo: true,
    });
    return incidentId;
  }
}

/**
 * The repository's default branch, read from `refs/remotes/origin/HEAD`, which
 * `git clone` sets and `git remote set-head` repairs. Null when it is not set,
 * in which case `gh pr create` falls back to its own default.
 */
export async function defaultBranch(worktree: string): Promise<string | null> {
  try {
    const { stdout } = await exec(
      'git', ['symbolic-ref', '--short', 'refs/remotes/origin/HEAD'], { cwd: worktree },
    );
    // "origin/main" -> "main"
    const ref = stdout.trim();
    const slash = ref.indexOf('/');
    return slash === -1 ? (ref || null) : (ref.slice(slash + 1) || null);
  } catch {
    return null;
  }
}
