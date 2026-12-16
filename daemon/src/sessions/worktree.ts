import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { existsSync, readFileSync, appendFileSync, mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const exec = promisify(execFile);

export async function git(cwd: string, args: string[]): Promise<string> {
  const { stdout } = await exec('git', args, { cwd, maxBuffer: 1 << 24 });
  return stdout.trim();
}

export async function isGitRepo(path: string): Promise<boolean> {
  try {
    const top = await git(path, ['rev-parse', '--show-toplevel']);
    return top.length > 0;
  } catch {
    return false;
  }
}

export async function defaultBranch(repo: string): Promise<string | null> {
  for (const attempt of [
    ['symbolic-ref', '--short', 'refs/remotes/origin/HEAD'],
    ['rev-parse', '--abbrev-ref', 'HEAD'],
  ]) {
    try {
      const out = await git(repo, attempt);
      if (out) return out.replace(/^origin\//, '');
    } catch { /* try next */ }
  }
  return null;
}

/** Keep the harness's own directory out of the user's repo status. */
export function excludeHarnessDir(repo: string): void {
  const excludeFile = join(repo, '.git', 'info', 'exclude');
  try {
    mkdirSync(join(repo, '.git', 'info'), { recursive: true });
    const current = existsSync(excludeFile) ? readFileSync(excludeFile, 'utf8') : '';
    if (!current.split('\n').some((l) => l.trim() === '.harness/')) {
      appendFileSync(excludeFile, `${current.endsWith('\n') || current === '' ? '' : '\n'}.harness/\n`);
    }
  } catch { /* a bare or unusual repo: not fatal */ }
}

export function slugify(s: string): string {
  const base = s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
  return base || 'session';
}

export function worktreePathFor(repo: string, sessionId: string): string {
  return join(repo, '.harness', 'worktrees', sessionId);
}

export interface WorktreeInfo { path: string; branch: string }

/**
 * One worktree per session on its own branch, so parallel sessions cannot
 * overwrite each other's files (ADR-003).
 */
export async function createWorktree(
  repo: string, sessionId: string, branchName: string,
): Promise<WorktreeInfo> {
  excludeHarnessDir(repo);
  const path = worktreePathFor(repo, sessionId);
  mkdirSync(join(repo, '.harness', 'worktrees'), { recursive: true });

  const branchExists = await git(repo, ['branch', '--list', branchName]).then((o) => o.length > 0).catch(() => false);
  if (existsSync(path)) return { path, branch: branchName };

  if (branchExists) {
    await git(repo, ['worktree', 'add', path, branchName]);
  } else {
    await git(repo, ['worktree', 'add', '-b', branchName, path]);
  }
  return { path, branch: branchName };
}

export async function removeWorktree(repo: string, path: string): Promise<void> {
  try {
    await git(repo, ['worktree', 'remove', '--force', path]);
  } catch {
    rmSync(path, { recursive: true, force: true });
    try { await git(repo, ['worktree', 'prune']); } catch { /* ignore */ }
  }
}

export async function worktreeExists(repo: string, path: string): Promise<boolean> {
  if (!existsSync(path)) return false;
  try {
    const list = await git(repo, ['worktree', 'list', '--porcelain']);
    return list.includes(path);
  } catch {
    return false;
  }
}

export interface DiffSummary {
  files: { path: string; added: number; removed: number }[];
  patch: string;
}

/** What the session changed, for the Ready-for-review panel. */
export async function diffSummary(worktree: string): Promise<DiffSummary> {
  const files: DiffSummary['files'] = [];
  let patch = '';
  try {
    // Include untracked files so a newly written file shows up.
    const untracked = (await git(worktree, ['ls-files', '--others', '--exclude-standard']))
      .split('\n').filter(Boolean);
    for (const f of untracked) {
      try { await git(worktree, ['add', '-N', '--', f]); } catch { /* ignore */ }
    }
    const numstat = await git(worktree, ['diff', '--numstat', 'HEAD']);
    for (const line of numstat.split('\n').filter(Boolean)) {
      const [a, r, ...rest] = line.split('\t');
      files.push({
        path: rest.join('\t'),
        added: a === '-' ? 0 : Number(a),
        removed: r === '-' ? 0 : Number(r),
      });
    }
    patch = await git(worktree, ['diff', 'HEAD']);
  } catch { /* no commits yet, or not a repo */ }
  return { files, patch: patch.slice(0, 200_000) };
}

export async function commitAll(worktree: string, message: string): Promise<string | null> {
  try {
    await git(worktree, ['add', '-A']);
    const status = await git(worktree, ['status', '--porcelain']);
    if (!status) return null;
    await git(worktree, ['-c', 'user.name=Harness', '-c', 'user.email=harness@localhost',
      'commit', '-m', message]);
    return await git(worktree, ['rev-parse', 'HEAD']);
  } catch {
    return null;
  }
}
