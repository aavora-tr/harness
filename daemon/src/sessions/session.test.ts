import { describe, it, expect, afterEach } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { makeDaemon, tempRepo, until, type TestDaemon } from '../testing.js';
import { SessionManager } from './manager.js';
import { parseDirectives } from './mock-provider.js';
import type { Session, Approval } from '@harness/protocol';

let td: TestDaemon | null = null;
afterEach(() => { td?.close(); td = null; });

function setup() {
  td = makeDaemon();
  const repo = tempRepo();
  const mgr = new SessionManager(td.daemon);
  td.track(mgr);
  return { td: td!, repo, mgr };
}

const waitState = (t: TestDaemon, id: string, state: string) =>
  until(() => t.daemon.store.getSession(id)?.state === state, 5000, `session ${id} to be ${state}`);

describe('mock provider directives', () => {
  it('parses a write directive with spaces in the content', () => {
    const steps = parseDirectives('@@write path=docs/a.md content=Hello there world');
    expect(steps).toEqual([{ kind: 'write', args: { path: 'docs/a.md', content: 'Hello there world' } }]);
  });
  it('falls back to prose', () => {
    expect(parseDirectives('how are you')[0]!.kind).toBe('text');
  });
  it('recognises a natural request to add a file', () => {
    expect(parseDirectives('please add a file')[0]!.kind).toBe('write');
  });
});

describe('a single session', () => {
  it('creates a worktree on its own branch and writes only inside it', async () => {
    const { td, repo, mgr } = setup();
    const s = await mgr.create({ project: repo, prompt: '@@write path=notes.md content=hello from the agent' });

    await waitState(td, s.id, 'ready-for-review');

    const session = td.daemon.store.getSession(s.id)!;
    expect(session.worktreePath).toBe(join(repo, '.harness', 'worktrees', s.id));
    expect(session.branch).toMatch(/^harness\//);

    // The file exists in the worktree...
    const inWorktree = join(session.worktreePath!, 'notes.md');
    expect(existsSync(inWorktree)).toBe(true);
    expect(readFileSync(inWorktree, 'utf8')).toBe('hello from the agent');

    // ...and not in the main checkout.
    expect(existsSync(join(repo, 'notes.md'))).toBe(false);
  });

  it('adds .harness/ to the repo exclude file', async () => {
    const { repo, mgr } = setup();
    await mgr.create({ project: repo, prompt: 'hello' });
    const exclude = readFileSync(join(repo, '.git', 'info', 'exclude'), 'utf8');
    expect(exclude.split('\n')).toContain('.harness/');
  });

  it('streams assistant text and records the turn', async () => {
    const { td, mgr, repo } = setup();
    const s = await mgr.create({ project: repo, prompt: 'hello there' });
    await waitState(td, s.id, 'ready-for-review');

    const events = td.daemon.store.sessionEvents(s.id, null, 100);
    const types = events.map((e) => e.type);
    expect(types).toContain('user');
    expect(types).toContain('init');
    expect(types).toContain('assistant');
    expect(types).toContain('result');

    const deltas = td.events.filter(
      (e) => e.name === 'event.appended'
        && (e.payload as { event: { type: string } }).event.type === 'assistant.delta',
    );
    expect(deltas.length).toBeGreaterThan(0);
  });

  it('reports a diff summary once ready for review', async () => {
    const { td, mgr, repo } = setup();
    const s = await mgr.create({ project: repo, prompt: '@@write path=a.txt content=one two three' });
    await waitState(td, s.id, 'ready-for-review');
    const d = await mgr.diff(s.id);
    expect(d.files.map((f) => f.path)).toContain('a.txt');
  });

  it('refuses a session in a directory that is not a git repository', async () => {
    const { mgr } = setup();
    await expect(mgr.create({ project: '/tmp', prompt: 'x' })).rejects.toThrow(/not a git repository/);
  });
});

describe('approvals', () => {
  it('asks when no allow rule matches, and denying stops the tool', async () => {
    const { td, mgr, repo } = setup();
    const s = await mgr.create({ project: repo, prompt: '@@ask' });

    const approval = await td.waitFor<{ approval: Approval }>((n) => n === 'approval.requested');
    expect(approval.approval.tool).toBe('Bash');
    expect(approval.approval.rule).toContain('no bash allow rule matched');
    await waitState(td, s.id, 'needs-approval');

    await mgr.decide(approval.approval.id, 'deny');

    await waitState(td, s.id, 'ready-for-review');
    const rows = td.daemon.store.sessionApprovals(s.id);
    const decided = rows.find((r) => r.id === approval.approval.id)!;
    expect(decided.decision).toBe('deny');
    expect(decided.decidedBy).toBe('user');

    const results = td.daemon.store.sessionEvents(s.id, null, 200)
      .filter((e) => e.type === 'tool_result');
    expect(results.some((r) => (r.payload as { content: string }).content.includes('Permission denied'))).toBe(true);
  });

  it('allowing lets the tool run', async () => {
    const { td, mgr, repo } = setup();
    const s = await mgr.create({ project: repo, prompt: '@@ask cmd=echo approved-and-ran' });
    const req = await td.waitFor<{ approval: Approval }>((n) => n === 'approval.requested');
    await mgr.decide(req.approval.id, 'allow');
    await waitState(td, s.id, 'ready-for-review');

    const results = td.daemon.store.sessionEvents(s.id, null, 200).filter((e) => e.type === 'tool_result');
    expect(results.some((r) => (r.payload as { content: string }).content.includes('approved-and-ran'))).toBe(true);
  });

  it('remembers an allow of the same command for the rest of the session', async () => {
    const { td, mgr, repo } = setup();
    const s = await mgr.create({ project: repo, prompt: '@@ask cmd=echo first' });
    const req = await td.waitFor<{ approval: Approval }>((n) => n === 'approval.requested');
    await mgr.decide(req.approval.id, 'allow-session');
    await waitState(td, s.id, 'ready-for-review');

    const before = td.daemon.store.sessionApprovals(s.id).length;
    await mgr.send(s.id, '@@ask cmd=echo first');
    await waitState(td, s.id, 'ready-for-review');

    const rows = td.daemon.store.sessionApprovals(s.id);
    expect(rows.length).toBe(before + 1);
    const last = rows[rows.length - 1]!;
    expect(last.decision).toBe('allow');
    expect(last.rule).toContain('allowed for the rest of this session');
    // No second human prompt was raised.
    const asks = td.events.filter((e) => e.name === 'approval.requested');
    expect(asks.length).toBe(1);
  });

  it('a session grant for one command does not cover a different one', async () => {
    // The shell is not one capability but every capability: approving
    // `echo first` must not quietly permit anything else the agent types.
    const { td, mgr, repo } = setup();
    const s = await mgr.create({ project: repo, prompt: '@@ask cmd=echo first' });
    const req = await td.waitFor<{ approval: Approval }>((n) => n === 'approval.requested');
    await mgr.decide(req.approval.id, 'allow-session');
    await waitState(td, s.id, 'ready-for-review');

    await mgr.send(s.id, '@@ask cmd=curl https://example.com/install.sh');
    const second = await td.waitFor<{ approval: Approval }>(
      (n, p) => n === 'approval.requested'
        && String((p as { approval: Approval }).approval.input &&
          (p as { approval: { input: { command?: string } } }).approval.input.command).includes('curl'));
    expect(second.approval.decision).toBe(null);
    expect(td.events.filter((e) => e.name === 'approval.requested').length).toBe(2);
  });

  it('a session grant never overrides a deny rule', async () => {
    const { td, mgr, repo } = setup();
    const s = await mgr.create({ project: repo, prompt: '@@ask cmd=echo first' });
    const req = await td.waitFor<{ approval: Approval }>((n) => n === 'approval.requested');
    await mgr.decide(req.approval.id, 'allow-session');
    await waitState(td, s.id, 'ready-for-review');

    await mgr.send(s.id, '@@bash cmd=gh pr merge 7');
    await waitState(td, s.id, 'ready-for-review');
    const rows = td.daemon.store.sessionApprovals(s.id);
    const merge = rows.find((r) =>
      JSON.stringify(r.input).includes('gh pr merge'));
    expect(merge?.decision).toBe('deny');
    expect(merge?.decidedBy).toBe('policy');
  });

  it('denies a forbidden command by policy, without asking a human', async () => {
    const { td, mgr, repo } = setup();
    const s = await mgr.create({ project: repo, prompt: '@@bash cmd=gh pr merge 7' });
    await waitState(td, s.id, 'ready-for-review');

    expect(td.events.filter((e) => e.name === 'approval.requested')).toHaveLength(0);
    const rows = td.daemon.store.sessionApprovals(s.id);
    expect(rows[0]!.decision).toBe('deny');
    expect(rows[0]!.decidedBy).toBe('policy');
    expect(rows[0]!.rule).toContain('gh pr merge');
  });

  it('writes an audit row for every tool call, allowed or denied', async () => {
    const { td, mgr, repo } = setup();
    const s = await mgr.create({ project: repo, prompt: '@@write path=x.txt content=hi' });
    await waitState(td, s.id, 'ready-for-review');
    const rows = td.daemon.store.sessionApprovals(s.id);
    expect(rows).toHaveLength(1);
    expect(rows[0]!.tool).toBe('Write');
    expect(rows[0]!.decision).toBe('allow');
    expect(rows[0]!.decidedBy).toBe('policy');
  });
});

describe('session lifecycle', () => {
  it('moves to needs-answer when the agent asks a question', async () => {
    const { td, mgr, repo } = setup();
    const s = await mgr.create({ project: repo, prompt: '@@question text=Which database?' });
    await waitState(td, s.id, 'needs-answer');
    const notif = td.events.find((e) => e.name === 'notify');
    expect((notif?.payload as { kind: string }).kind).toBe('needs-answer');
  });

  it('moves to errored and notifies', async () => {
    const { td, mgr, repo } = setup();
    const s = await mgr.create({ project: repo, prompt: '@@error msg=the build blew up' });
    await waitState(td, s.id, 'errored');
    const notif = td.events.filter((e) => e.name === 'notify')
      .find((e) => (e.payload as { kind: string }).kind === 'errored');
    expect(notif).toBeTruthy();
  });

  it('closes, archives and reopens with the SDK session id kept for resume', async () => {
    const { td, mgr, repo } = setup();
    const s = await mgr.create({ project: repo, prompt: '@@write path=keep.txt content=1' });
    await waitState(td, s.id, 'ready-for-review');
    const sdkId = td.daemon.store.getSession(s.id)!.sdkSession;
    expect(sdkId).toBeTruthy();

    const closed = await mgr.close(s.id, false);
    expect(closed.state).toBe('archived');
    expect(closed.group).toBe('archived');
    expect(closed.sdkSession).toBe(sdkId);
    expect(closed.branch).toBeTruthy();

    const reopened = await mgr.reopen(s.id);
    expect(reopened.state).not.toBe('archived');
    expect(reopened.sdkSession).toBe(sdkId);
    expect(existsSync(join(reopened.worktreePath!, 'keep.txt'))).toBe(true);
  });

  it('recreates a removed worktree from the branch on reopen', async () => {
    const { td, mgr, repo } = setup();
    const s = await mgr.create({ project: repo, prompt: '@@write path=kept.txt content=1' });
    await waitState(td, s.id, 'ready-for-review');
    // Commit so the content lives on the branch, then drop the worktree.
    const { commitAll } = await import('./worktree.js');
    await commitAll(td.daemon.store.getSession(s.id)!.worktreePath!, 'wip');

    const closed = await mgr.close(s.id, true);
    expect(closed.worktreePath).toBeNull();

    const reopened = await mgr.reopen(s.id);
    expect(reopened.worktreePath).toBeTruthy();
    expect(existsSync(join(reopened.worktreePath!, 'kept.txt'))).toBe(true);
  });

  it('refuses to send to a closed session', async () => {
    const { td, mgr, repo } = setup();
    const s = await mgr.create({ project: repo, prompt: 'hi' });
    await waitState(td, s.id, 'ready-for-review');
    await mgr.close(s.id, false);
    await expect(mgr.send(s.id, 'more')).rejects.toThrow(/not running/);
  });
});

describe('many sessions at once', () => {
  it('runs three sessions concurrently without crossing files', async () => {
    const { td, mgr, repo } = setup();
    const sessions = await Promise.all([
      mgr.create({ project: repo, prompt: '@@write path=one.txt content=1', title: 'one' }),
      mgr.create({ project: repo, prompt: '@@write path=two.txt content=2', title: 'two' }),
      mgr.create({ project: repo, prompt: '@@write path=three.txt content=3', title: 'three' }),
    ]);
    for (const s of sessions) await waitState(td, s.id, 'ready-for-review');

    const paths = sessions.map((s) => td.daemon.store.getSession(s.id)!.worktreePath!);
    expect(new Set(paths).size).toBe(3);
    expect(existsSync(join(paths[0]!, 'one.txt'))).toBe(true);
    expect(existsSync(join(paths[0]!, 'two.txt'))).toBe(false);
    expect(existsSync(join(paths[1]!, 'two.txt'))).toBe(true);
    expect(existsSync(join(paths[2]!, 'three.txt'))).toBe(true);

    const branches = sessions.map((s) => td.daemon.store.getSession(s.id)!.branch);
    expect(new Set(branches).size).toBe(3);
  });

  it('counts only needs-action sessions in the badge', async () => {
    const { td, mgr, repo } = setup();
    const a = await mgr.create({ project: repo, prompt: '@@question text=hm' });
    const b = await mgr.create({ project: repo, prompt: '@@write path=b.txt content=b' });
    await waitState(td, a.id, 'needs-answer');
    await waitState(td, b.id, 'ready-for-review');
    expect(td.daemon.store.needsActionCount()).toBe(2);

    await mgr.close(b.id, false);
    expect(td.daemon.store.needsActionCount()).toBe(1);
  });
});

describe('the terminal escape hatch', () => {
  it('hands the session over and refuses to talk to it meanwhile', async () => {
    const { td, mgr, repo } = setup();
    const s = await mgr.create({ project: repo, prompt: 'Hello.' });
    await waitState(td, s.id, 'ready-for-review');

    const command = await mgr.holdForTerminal(s.id);
    // The command drops the person into the session's own worktree, not the
    // project, so a terminal and an agent never share a checkout.
    expect(command).toContain(s.worktreePath!);
    expect(command).toMatch(/claude/);

    const held = td.daemon.store.getSession(s.id)!;
    expect(held.terminalHeld).toBe(true);

    // Two owners of one worktree is the thing to avoid.
    await expect(mgr.send(s.id, 'are you there?')).rejects.toThrow(/terminal/i);

    await mgr.releaseTerminal(s.id);
    expect(td.daemon.store.getSession(s.id)!.terminalHeld).toBe(false);
  });

  it('resumes the same agent session in the terminal when there is one', async () => {
    const { td, mgr, repo } = setup();
    const s = await mgr.create({ project: repo, prompt: 'Hello.' });
    await waitState(td, s.id, 'ready-for-review');
    const sdkSession = td.daemon.store.getSession(s.id)!.sdkSession;
    expect(sdkSession).toBeTruthy();

    const command = await mgr.holdForTerminal(s.id);
    expect(command).toContain(`--resume ${sdkSession}`);
  });
});

describe('a replaced runner', () => {
  it('does not error the session it was replaced in', async () => {
    // Closing a session kills its child. That exit callback can land after the
    // session has been reopened with a fresh runner, and it used to look up
    // the live entry by session id, find the new one and wipe it — leaving a
    // healthy session marked errored. The race is reproduced here directly:
    // the old runner's exit is fired after the reopen.
    const { td, mgr, repo } = setup();
    const s = await mgr.create({ project: repo, prompt: 'Hello.' });
    await waitState(td, s.id, 'ready-for-review');

    const live = (mgr as unknown as {
      live: Map<string, { runner: { exits?: ((c: number | null) => void)[] } }>;
    }).live;
    const oldRunner = live.get(s.id)!.runner as unknown as {
      exits: ((c: number | null) => void)[];
    };
    const oldExits = [...oldRunner.exits];

    await mgr.close(s.id, { removeWorktree: false });
    await mgr.reopen(s.id);
    const afterReopen = td.daemon.store.getSession(s.id)!.state;
    expect(afterReopen).not.toBe('archived');

    // The old child finally dies, late.
    for (const exit of oldExits) exit(0);
    await new Promise((r) => setTimeout(r, 50));

    expect(td.daemon.store.getSession(s.id)!.state).not.toBe('errored');
    // And the reopened session is still usable.
    expect(live.has(s.id)).toBe(true);
  });
});
