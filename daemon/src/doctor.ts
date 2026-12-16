import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import type { DoctorCheck } from '@harness/protocol';
import type { Daemon } from './core.js';
import { userClaudeDir } from './discovery/scan.js';
import { IS_MAC } from './paths.js';

const exec = promisify(execFile);

async function version(cmd: string, args: string[]): Promise<string | null> {
  try {
    const { stdout, stderr } = await exec(cmd, args, { timeout: 10_000 });
    return `${stdout}${stderr}`.trim().split('\n')[0] ?? '';
  } catch {
    return null;
  }
}

function countFiles(dir: string, match: (name: string) => boolean): number {
  if (!existsSync(dir)) return 0;
  let n = 0;
  const walk = (d: string, depth: number): void => {
    if (depth > 6) return;
    let entries: string[];
    try { entries = readdirSync(d, { withFileTypes: true }).map((e) => (e.isDirectory() ? `d:${e.name}` : e.name)); }
    catch { return; }
    for (const entry of entries) {
      if (entry.startsWith('d:')) walk(join(d, entry.slice(2)), depth + 1);
      else if (match(entry)) n += 1;
    }
  };
  walk(dir, 0);
  return n;
}

export async function runDoctor(d: Daemon): Promise<{ checks: DoctorCheck[]; ok: boolean }> {
  const checks: DoctorCheck[] = [];
  const add = (c: DoctorCheck) => checks.push(c);

  // Claude Code: the SDK runs it underneath (ADR-001).
  const claude = await version('claude', ['--version']);
  add({
    id: 'claude',
    label: 'Claude Code',
    status: claude ? 'pass' : 'fail',
    detail: claude ?? 'not found on PATH',
    fix: claude ? null : 'Install Claude Code: npm install -g @anthropic-ai/claude-code',
    blocking: true,
  });

  const git = await version('git', ['--version']);
  add({
    id: 'git',
    label: 'git',
    status: git ? 'pass' : 'fail',
    detail: git ?? 'not found on PATH',
    fix: git ? null : 'Install the Xcode command line tools: xcode-select --install',
    blocking: true,
  });

  const gitWorktree = git ? await version('git', ['worktree', 'list']) : null;
  add({
    id: 'git-worktree',
    label: 'git worktree',
    status: git && gitWorktree !== null ? 'pass' : git ? 'warn' : 'fail',
    detail: git ? 'worktrees are supported' : 'needs git',
    fix: null,
    blocking: false,
  });

  const gh = await version('gh', ['--version']);
  let ghAuthed = false;
  if (gh) ghAuthed = (await version('gh', ['auth', 'status'])) !== null;
  add({
    id: 'gh',
    label: 'GitHub CLI',
    status: gh ? (ghAuthed ? 'pass' : 'warn') : 'warn',
    detail: gh ? (ghAuthed ? `${gh}, signed in` : `${gh}, not signed in`) : 'not found on PATH',
    fix: gh
      ? (ghAuthed ? null : 'Sign in with: gh auth login')
      : 'Install it with: brew install gh. Without it, draft pull requests are disabled.',
    blocking: false,
  });

  const tmux = await version('tmux', ['-V']);
  add({
    id: 'tmux',
    label: 'tmux',
    status: tmux ? 'pass' : 'warn',
    detail: tmux ?? 'not found; "Open in terminal" will use Terminal.app instead',
    fix: tmux ? null : 'Optional. Install with: brew install tmux',
    blocking: false,
  });

  const aws = await version('aws', ['--version']);
  add({
    id: 'aws',
    label: 'AWS CLI',
    status: aws ? 'pass' : 'warn',
    detail: aws ?? 'not found; CloudWatch evidence will be unavailable',
    fix: aws ? null : 'Optional. Install with: brew install awscli',
    blocking: false,
  });

  add({
    id: 'daemon',
    label: 'Harness daemon',
    status: 'pass',
    detail: `running, pid ${process.pid}, up ${Math.round((Date.now() - d.startedAt) / 1000)}s`,
    fix: null,
    blocking: true,
  });

  const home = userClaudeDir();
  const agents = countFiles(join(home, 'agents'), (n) => n.endsWith('.md'));
  const skills = countFiles(join(home, 'skills'), (n) => n === 'SKILL.md');
  const commands = countFiles(join(home, 'commands'), (n) => n.endsWith('.md'));
  add({
    id: 'claude-dir',
    label: '~/.claude',
    status: existsSync(home) ? 'pass' : 'warn',
    detail: existsSync(home)
      ? `${agents} agent(s), ${skills} skill(s), ${commands} command(s)`
      : `${home} not found`,
    fix: existsSync(home) ? null : 'Run Claude Code once to create it, or add agents and skills yourself.',
    blocking: false,
  });

  add({
    id: 'policy',
    label: 'Policy file',
    status: d.policyEngine.valid ? 'pass' : 'fail',
    detail: d.policyEngine.valid ? 'valid' : (d.policyEngine.error ?? 'invalid'),
    fix: d.policyEngine.valid ? null : 'Fix policy.json, or reset it from Settings. On-call stays off until it is valid.',
    blocking: false,
  });

  add({
    id: 'keychain',
    label: 'Credential storage',
    status: d.secrets.kind === 'keychain' ? 'pass' : 'warn',
    detail: d.secrets.kind === 'keychain'
      ? 'macOS Keychain'
      : `in-memory only (not macOS), so credentials are lost when the daemon restarts`,
    fix: d.secrets.kind === 'keychain' ? null
      : 'This is expected off macOS. Demo connectors need no credentials.',
    blocking: false,
  });

  if (!IS_MAC) {
    add({
      id: 'platform',
      label: 'Platform',
      status: 'warn',
      detail: `${process.platform}: notifications and the Keychain are macOS-only`,
      fix: 'Everything else works. The Mac app is the native client.',
      blocking: false,
    });
  }

  const ok = !checks.some((c) => c.blocking && c.status === 'fail');
  d.bus.emit('doctor.result', { checks, ok });
  return { checks, ok };
}
