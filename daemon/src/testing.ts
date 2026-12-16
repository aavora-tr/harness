import { mkdtempSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import pino from 'pino';
import { Daemon } from './core.js';
import type { NotificationName } from '@harness/protocol';

/** A logger that writes nowhere, so tests stay quiet and leave no files. */
export const silentLogger = () => pino({ level: 'silent' });

export function tempDir(prefix = 'harness-test-'): string {
  return mkdtempSync(join(tmpdir(), prefix));
}

/** A real git repository with one commit, for worktree tests. */
export function tempRepo(files: Record<string, string> = { 'README.md': '# demo\n' }): string {
  const dir = tempDir('harness-repo-');
  const run = (args: string[]) => execFileSync('git', args, { cwd: dir, stdio: 'pipe' });
  run(['init', '-q', '-b', 'main']);
  run(['config', 'user.email', 'test@example.com']);
  run(['config', 'user.name', 'Test']);
  for (const [path, content] of Object.entries(files)) {
    const full = join(dir, path);
    mkdirSync(join(full, '..'), { recursive: true });
    writeFileSync(full, content);
  }
  run(['add', '-A']);
  run(['commit', '-q', '-m', 'initial']);
  return dir;
}

export interface TestDaemon {
  daemon: Daemon;
  /** Managers registered here are shut down before the database closes. */
  track(m: { shutdown(): void }): void;
  home: string;
  /** Every notification the daemon emitted, in order. */
  events: { name: NotificationName; payload: unknown }[];
  waitFor<T = unknown>(
    predicate: (name: NotificationName, payload: unknown) => boolean,
    timeoutMs?: number,
  ): Promise<T>;
  close(): void;
}

export function makeDaemon(): TestDaemon {
  const home = tempDir('harness-home-');
  process.env.HARNESS_HOME = home;
  process.env.HARNESS_RUNNER = 'inproc';
  process.env.HARNESS_MOCK_DELAY_MS = '0';
  process.env.HARNESS_FORCE_PROVIDER = 'mock';

  const daemon = new Daemon({
    dbFile: join(home, 'harness.db'),
    policyFile: join(home, 'policy.json'),
    logger: silentLogger() as unknown as Daemon['log'],
  });

  const tracked: { shutdown(): void }[] = [];
  const events: { name: NotificationName; payload: unknown }[] = [];
  const listeners: ((n: NotificationName, p: unknown) => void)[] = [];
  daemon.bus.onAny((name, payload) => {
    events.push({ name, payload });
    for (const l of [...listeners]) l(name, payload);
  });

  return {
    daemon,
    home,
    events,
    track(m) { tracked.push(m); },
    waitFor<T>(predicate: (n: NotificationName, p: unknown) => boolean, timeoutMs = 5000): Promise<T> {
      const existing = events.find((e) => predicate(e.name, e.payload));
      if (existing) return Promise.resolve(existing.payload as T);
      return new Promise<T>((resolve, reject) => {
        const timer = setTimeout(() => {
          cleanup();
          reject(new Error(`timed out after ${timeoutMs}ms waiting for a notification`));
        }, timeoutMs);
        const fn = (n: NotificationName, p: unknown) => {
          if (!predicate(n, p)) return;
          cleanup();
          resolve(p as T);
        };
        const cleanup = () => {
          clearTimeout(timer);
          const i = listeners.indexOf(fn);
          if (i >= 0) listeners.splice(i, 1);
        };
        listeners.push(fn);
      });
    },
    close() {
      for (const m of tracked) m.shutdown();
      daemon.close();
    },
  };
}

/** Poll until a condition holds, for state that is not announced. */
export async function until(
  fn: () => boolean | Promise<boolean>, timeoutMs = 5000, label = 'condition',
): Promise<void> {
  const start = Date.now();
  for (;;) {
    if (await fn()) return;
    if (Date.now() - start > timeoutMs) throw new Error(`timed out waiting for ${label}`);
    await new Promise((r) => setTimeout(r, 10));
  }
}
