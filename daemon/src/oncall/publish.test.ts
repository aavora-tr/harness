import { describe, it, expect, afterEach } from 'vitest';
import { execFileSync } from 'node:child_process';
import { writeFileSync, readFileSync, existsSync, mkdirSync, chmodSync } from 'node:fs';
import { join } from 'node:path';
import { makeDaemon, tempRepo, tempDir, type TestDaemon } from '../testing.js';
import { SessionManager } from '../sessions/manager.js';
import { PollerRunner } from '../pollers/runner.js';
import { OncallOrchestrator } from './orchestrator.js';

/**
 * The publishing path is the only thing Harness does that leaves this machine,
 * so it is checked against a real git remote and a recording `gh`, not a mock
 * of its own code: the test reads back the exact argv the harness used.
 */

const originalPath = process.env.PATH;
let td: TestDaemon | null = null;

afterEach(() => {
  process.env.PATH = originalPath;
  td?.close();
  td = null;
});

/** A `gh` on PATH that records its arguments and answers like the real one. */
function recordingGh(): { dir: string; calls: () => string[][] } {
  const dir = tempDir('harness-bin-');
  const log = join(dir, 'calls.jsonl');
  writeFileSync(join(dir, 'gh'), `#!/usr/bin/env node
const { appendFileSync } = require('node:fs');
appendFileSync(${JSON.stringify(log)}, JSON.stringify(process.argv.slice(2)) + '\\n');
if (process.argv[2] === 'pr' && process.argv[3] === 'create') {
  console.log('https://github.com/demo/demo/pull/1');
}
process.exit(0);
`);
  chmodSync(join(dir, 'gh'), 0o755);
  return {
    dir,
    calls: () => (existsSync(log)
      ? readFileSync(log, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l) as string[])
      : []),
  };
}

/** A repository with a real bare `origin`, so a push genuinely pushes. */
function repoWithOrigin(): { repo: string; origin: string } {
  const repo = tempRepo({ 'README.md': '# demo\n', 'src/app.ts': 'export const a = 1;\n' });
  const origin = tempDir('harness-origin-');
  execFileSync('git', ['init', '-q', '--bare', origin]);
  execFileSync('git', ['remote', 'add', 'origin', origin], { cwd: repo });
  execFileSync('git', ['push', '-q', '-u', 'origin', 'main'], { cwd: repo });
  return { repo, origin };
}

function setup(shadow: boolean, repo: string) {
  const t = makeDaemon();
  td = t;
  const sessions = new SessionManager(t.daemon);
  t.track(sessions);
  const pollers = new PollerRunner(t.daemon, 10_000);
  t.track({ shutdown: () => pollers.stop() });
  const oncall = new OncallOrchestrator(t.daemon, sessions, pollers);
  oncall.start();
  t.track({ shutdown: () => oncall.stop() });

  t.daemon.store.addProject({
    path: repo, name: 'demo', defaultBranch: 'main', addedAt: Date.now(),
  });
  t.daemon.store.set('oncall_project', repo);
  t.daemon.setOncallEnabled(true);
  const policy = t.daemon.policyEngine.policy;
  t.daemon.setPolicy({ ...policy, oncall: { ...policy.oncall, shadow } });
  return { t, sessions, oncall };
}

/** Every event belonging to the fix session, if one exists yet. */
function fixEvents(t: TestDaemon) {
  const fix = t.daemon.store.listSessions(true).find((s) => s.kind === 'oncall-fix');
  return fix ? t.daemon.store.sessionEvents(fix.id, null, 300) : [];
}

async function until(fn: () => boolean | Promise<boolean>, ms = 25_000): Promise<boolean> {
  const deadline = Date.now() + ms;
  while (Date.now() < deadline) {
    if (await fn()) return true;
    await new Promise((r) => setTimeout(r, 80));
  }
  return false;
}

describe('publishing a fix', () => {
  it('opens a draft pull request and never merges one', { timeout: 60_000 }, async () => {
    const gh = recordingGh();
    process.env.PATH = `${gh.dir}:${originalPath}`;
    const { repo, origin } = repoWithOrigin();
    const { t, sessions, oncall } = setup(false, repo);

    await oncall.simulate('code');
    // Wait for the publish itself, not for the session state: the agent
    // finishing and the orchestrator publishing are two different moments.
    const ok = await until(() => fixEvents(t).some((e) =>
      e.type === 'oncall.fix.draft_pr' || e.type === 'oncall.fix.pr_failed'));
    expect(ok, JSON.stringify(fixEvents(t).map((e) => e.type))).toBe(true);

    const calls = gh.calls();
    const create = calls.find((c) => c[0] === 'pr' && c[1] === 'create');
    expect(create, `gh calls were ${JSON.stringify(calls)}`).toBeTruthy();
    // Safety invariant 1: a draft, always, and nothing that merges or releases.
    expect(create).toContain('--draft');
    expect(calls.some((c) => c.join(' ').includes('pr merge'))).toBe(false);
    expect(calls.some((c) => c.join(' ').includes('release create'))).toBe(false);
    expect(calls.some((c) => c.join(' ').includes('workflow run'))).toBe(false);

    // The branch really reached the remote, and it is not the default branch.
    const fix = t.daemon.store.listSessions(true).find((s) => s.kind === 'oncall-fix')!;
    const remoteBranches = execFileSync('git', ['branch', '--list'], { cwd: origin, encoding: 'utf8' });
    expect(remoteBranches).toContain(fix.branch!);
    expect(fix.branch).toMatch(/^harness\//);
    // The default branch was not touched.
    const mainSha = execFileSync('git', ['rev-parse', 'main'], { cwd: origin, encoding: 'utf8' }).trim();
    const localMain = execFileSync('git', ['rev-parse', 'main'], { cwd: repo, encoding: 'utf8' }).trim();
    expect(mainSha).toBe(localMain);

    const events = t.daemon.store.sessionEvents(fix.id, null, 200);
    expect(events.some((e) => e.type === 'oncall.fix.draft_pr')).toBe(true);
  });

  it('pushes nothing at all in shadow mode', { timeout: 60_000 }, async () => {
    const gh = recordingGh();
    process.env.PATH = `${gh.dir}:${originalPath}`;
    const { repo, origin } = repoWithOrigin();
    const { t, sessions, oncall } = setup(true, repo);

    await oncall.simulate('code');
    const ok = await until(() => fixEvents(t).some((e) => e.type === 'oncall.fix.shadow'));
    expect(ok, JSON.stringify(fixEvents(t).map((e) => e.type))).toBe(true);

    expect(gh.calls()).toEqual([]);
    const branches = execFileSync('git', ['branch', '--list'], { cwd: origin, encoding: 'utf8' });
    expect(branches).not.toContain('harness/');

    const fix = t.daemon.store.listSessions(true).find((s) => s.kind === 'oncall-fix')!;
    const events = t.daemon.store.sessionEvents(fix.id, null, 200);
    expect(events.some((e) => e.type === 'oncall.fix.shadow')).toBe(true);
    expect(events.some((e) => e.type === 'oncall.fix.draft_pr')).toBe(false);
    // The diff is kept so a person can read it.
    const shadow = events.find((e) => e.type === 'oncall.fix.shadow')!;
    expect(JSON.stringify(shadow.payload)).toContain('resolvePlan');
  });
});

describe('a simulated incident', () => {
  it('is marked as demo data, so no real model is sent after it', async () => {
    // "Try it" fabricates an incident. There is nothing behind a demo
    // connector for a real model to read, so a session started from one must
    // be marked demo and run the scripted provider — otherwise the button
    // spends real budget to report that it could not check anything.
    const { repo } = repoWithOrigin();
    const { t, oncall } = setup(true, repo);

    await oncall.simulate('code');
    const ok = await until(() =>
      t.daemon.store.listSessions(true).some((s) => s.kind === 'oncall-triage'));
    expect(ok).toBe(true);

    const triage = t.daemon.store.listSessions(true).find((s) => s.kind === 'oncall-triage')!;
    expect(triage.demo).toBe(true);
    expect(t.daemon.usesMockProvider(triage.demo)).toBe(true);

    // The fix session it spawns inherits that, rather than deciding again.
    const spawned = await until(() =>
      t.daemon.store.listSessions(true).some((s) => s.kind === 'oncall-fix'));
    expect(spawned).toBe(true);
    const fix = t.daemon.store.listSessions(true).find((s) => s.kind === 'oncall-fix')!;
    expect(fix.demo).toBe(true);
  });

  it('decides the provider from the incident, not the kind of session', () => {
    const { repo } = repoWithOrigin();
    const { t } = setup(true, repo);
    delete process.env.HARNESS_FORCE_PROVIDER;
    try {
      t.daemon.store.set('model_auth', 'local-claude');
      // A real incident with model auth configured goes to the real model...
      expect(t.daemon.usesMockProvider(false)).toBe(false);
      // ...and a fabricated one never does.
      expect(t.daemon.usesMockProvider(true)).toBe(true);
    } finally {
      process.env.HARNESS_FORCE_PROVIDER = 'mock';
    }
  });
});
