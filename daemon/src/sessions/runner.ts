import { spawn, type ChildProcess } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { NdjsonParser, encode, type FromRunner, type ToRunner } from './runner-protocol.js';
import { RunnerCore } from './runner-core.js';

export interface RunnerHandle {
  readonly kind: 'child' | 'inprocess';
  send(m: ToRunner): void;
  onMessage(cb: (m: FromRunner) => void): void;
  onExit(cb: (code: number | null) => void): void;
  kill(): void;
  readonly alive: boolean;
}

function runnerEntryPath(): string {
  const here = dirname(fileURLToPath(import.meta.url));
  const compiled = join(here, 'runner-entry.js');
  return existsSync(compiled) ? compiled : join(here, '..', '..', 'dist', 'sessions', 'runner-entry.js');
}

class ChildRunner implements RunnerHandle {
  readonly kind = 'child' as const;
  private readonly child: ChildProcess;
  private readonly parser = new NdjsonParser();
  private readonly listeners: ((m: FromRunner) => void)[] = [];
  private readonly exits: ((c: number | null) => void)[] = [];
  private dead = false;

  constructor(env: Record<string, string>) {
    this.child = spawn(process.execPath, [runnerEntryPath()], {
      stdio: ['pipe', 'pipe', 'pipe'],
      env: { ...process.env, ...env },
    });
    this.child.stdout?.setEncoding('utf8');
    this.child.stdout?.on('data', (c: string) => {
      this.parser.push(c, (v) => { for (const l of this.listeners) l(v as FromRunner); });
    });
    this.child.stderr?.setEncoding('utf8');
    this.child.stderr?.on('data', (c: string) => {
      for (const l of this.listeners) l({ t: 'fatal', message: String(c).trim() });
    });
    this.child.on('exit', (code) => {
      this.dead = true;
      for (const e of this.exits) e(code);
    });
  }

  send(m: ToRunner): void {
    if (!this.dead) this.child.stdin?.write(encode(m));
  }
  onMessage(cb: (m: FromRunner) => void): void { this.listeners.push(cb); }
  onExit(cb: (code: number | null) => void): void { this.exits.push(cb); }
  kill(): void { if (!this.dead) this.child.kill('SIGTERM'); }
  get alive(): boolean { return !this.dead; }
}

class InProcessRunner implements RunnerHandle {
  readonly kind = 'inprocess' as const;
  private readonly core: RunnerCore;
  private readonly listeners: ((m: FromRunner) => void)[] = [];
  private readonly exits: ((c: number | null) => void)[] = [];
  private dead = false;

  constructor() {
    this.core = new RunnerCore((m) => {
      for (const l of this.listeners) l(m);
    });
  }

  send(m: ToRunner): void {
    if (this.dead) return;
    this.core.handle(m);
    if (m.t === 'stop') {
      this.dead = true;
      queueMicrotask(() => { for (const e of this.exits) e(0); });
    }
  }
  onMessage(cb: (m: FromRunner) => void): void { this.listeners.push(cb); }
  onExit(cb: (code: number | null) => void): void { this.exits.push(cb); }
  kill(): void {
    if (this.dead) return;
    this.dead = true;
    this.core.handle({ t: 'stop' });
    for (const e of this.exits) e(0);
  }
  get alive(): boolean { return !this.dead; }
}

/**
 * HARNESS_RUNNER=inproc keeps runners inside the daemon process. That is for
 * the unit tests only; a real session always gets its own process.
 */
export function createRunner(env: Record<string, string> = {}): RunnerHandle {
  if (process.env.HARNESS_RUNNER === 'inproc') return new InProcessRunner();
  return new ChildRunner(env);
}
