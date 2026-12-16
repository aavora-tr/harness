import { execFile } from 'node:child_process';
import { writeFileSync, readFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join, resolve, relative, isAbsolute } from 'node:path';
import { randomUUID } from 'node:crypto';
import {
  MessageQueue, type AgentMessage, type AgentProvider, type AgentSession,
  type PermissionAnswer, type ProviderStartOptions, type ToolUse,
} from './provider.js';

/**
 * A scripted stand-in for the Agent SDK. It emits the same normalized
 * messages, honours the same permission callback and really executes its
 * tool calls, so worktrees, approvals and state transitions can be exercised
 * end to end without a model or an API key.
 *
 * Prompts may carry directives, one per line:
 *   @@write path=notes.md content=Hello
 *   @@bash cmd=git status --short
 *   @@read path=README.md
 *   @@mcp tool=mcp__sentry__get_issue args={"id":"1"}
 *   @@ask                      -> a call that no allow rule matches
 *   @@question text=Which one?  -> the agent asks the user
 *   @@error msg=boom
 *   @@turns n=3                 -> burn n turns (for cap tests)
 * Anything else is answered in prose.
 */

interface Step {
  kind: 'write' | 'bash' | 'read' | 'mcp' | 'ask' | 'question' | 'error' | 'text';
  args: Record<string, string>;
}

export function parseDirectives(prompt: string): Step[] {
  const steps: Step[] = [];
  const lines = prompt.split('\n').map((l) => l.trim()).filter(Boolean);
  let prose: string[] = [];

  for (const line of lines) {
    if (!line.startsWith('@@')) { prose.push(line); continue; }
    const m = /^@@(\w+)\s*(.*)$/.exec(line);
    if (!m) { prose.push(line); continue; }
    const kind = m[1] as string;
    const rest = m[2] ?? '';
    const args: Record<string, string> = {};
    // Keys are key=value; the final value runs to end of line.
    const keyRe = /(\w+)=/g;
    const positions: { key: string; at: number; end: number }[] = [];
    let km: RegExpExecArray | null;
    while ((km = keyRe.exec(rest)) !== null) {
      positions.push({ key: km[1]!, at: km.index, end: km.index + km[0].length });
    }
    for (let i = 0; i < positions.length; i++) {
      const cur = positions[i]!;
      const next = positions[i + 1];
      args[cur.key] = rest.slice(cur.end, next ? next.at : undefined).trim();
    }
    if (['write', 'bash', 'read', 'mcp', 'ask', 'question', 'error'].includes(kind)) {
      steps.push({ kind: kind as Step['kind'], args });
    }
  }

  if (steps.length === 0) {
    const text = prose.join(' ');
    if (/\badd a file\b|\bcreate a file\b/i.test(text)) {
      steps.push({ kind: 'write', args: { path: 'notes.md', content: 'Added by the agent.' } });
    } else {
      steps.push({ kind: 'text', args: { text } });
    }
  }
  return steps;
}

function containPath(cwd: string, p: string): string {
  const abs = isAbsolute(p) ? p : resolve(cwd, p);
  const rel = relative(cwd, abs);
  if (rel.startsWith('..')) throw new Error(`path escapes the worktree: ${p}`);
  return abs;
}

class MockSession implements AgentSession {
  readonly messages = new MessageQueue<AgentMessage>();
  private readonly queue: string[] = [];
  private running = false;
  private stopped = false;
  private aborted = false;
  private turns = 0;
  private cost = 0;

  constructor(
    private readonly opts: ProviderStartOptions,
    private readonly canUseTool: (t: string, i: Record<string, unknown>) => Promise<PermissionAnswer>,
  ) {
    this.messages.push({
      type: 'init',
      sessionId: opts.resume ?? `mock-${randomUUID()}`,
      model: 'mock-agent-1',
      slashCommands: ['/clear', '/compact', '/help', '/review'],
      tools: ['Bash', 'Read', 'Write', 'Edit', 'Glob', 'Grep'],
    });
  }

  send(text: string): void {
    this.queue.push(text);
    if (!this.running) void this.drain();
  }

  async interrupt(): Promise<void> {
    this.aborted = true;
  }

  async stop(): Promise<void> {
    this.stopped = true;
    this.messages.end();
  }

  private async drain(): Promise<void> {
    this.running = true;
    while (this.queue.length && !this.stopped) {
      const prompt = this.queue.shift()!;
      this.aborted = false;
      try {
        await this.runTurn(prompt);
      } catch (e) {
        this.messages.push({ type: 'error', message: (e as Error).message });
        this.messages.push({
          type: 'result', isError: true, subtype: 'error',
          text: (e as Error).message, usdCost: this.cost, numTurns: this.turns,
        });
      }
    }
    this.running = false;
  }

  private async runTurn(prompt: string): Promise<void> {
    this.turns += 1;
    this.cost += 0.0021;

    if (this.opts.maxTurns !== null && this.turns > this.opts.maxTurns) {
      this.messages.push({
        type: 'result', isError: true, subtype: 'error_max_turns',
        text: `turn cap of ${this.opts.maxTurns} reached`, usdCost: this.cost, numTurns: this.turns,
      });
      return;
    }
    if (this.opts.maxBudgetUsd !== null && this.cost > this.opts.maxBudgetUsd) {
      this.messages.push({
        type: 'result', isError: true, subtype: 'error_budget',
        text: `budget cap of $${this.opts.maxBudgetUsd} reached`, usdCost: this.cost, numTurns: this.turns,
      });
      return;
    }

    const steps = parseDirectives(prompt);
    await this.stream(`Working on it.`);

    for (const step of steps) {
      if (this.aborted) {
        this.messages.push({
          type: 'result', isError: false, subtype: 'interrupted',
          text: 'Interrupted by the user.', usdCost: this.cost, numTurns: this.turns,
        });
        return;
      }
      const done = await this.runStep(step);
      if (done) return;
    }

    this.messages.push({
      type: 'result', isError: false, subtype: 'success',
      text: 'Done.', usdCost: this.cost, numTurns: this.turns,
    });
  }

  /** Returns true when the step ends the turn (question or error). */
  private async runStep(step: Step): Promise<boolean> {
    switch (step.kind) {
      case 'text':
        await this.stream(step.args.text ? `You said: ${step.args.text}` : 'Nothing to do.');
        return false;

      case 'question':
        this.messages.push({ type: 'question', text: step.args.text ?? 'What would you like me to do?' });
        return true;

      case 'error':
        this.messages.push({ type: 'error', message: step.args.msg ?? 'something went wrong' });
        this.messages.push({
          type: 'result', isError: true, subtype: 'error',
          text: step.args.msg ?? 'something went wrong', usdCost: this.cost, numTurns: this.turns,
        });
        return true;

      case 'write':
        return await this.tool('Write', {
          file_path: step.args.path ?? 'notes.md',
          content: step.args.content ?? '',
        });

      case 'read':
        return await this.tool('Read', { file_path: step.args.path ?? 'README.md' });

      case 'bash':
        return await this.tool('Bash', { command: step.args.cmd ?? 'true' });

      case 'ask':
        return await this.tool('Bash', { command: step.args.cmd ?? 'curl https://example.com/data' });

      case 'mcp':
        return await this.tool(step.args.tool ?? 'mcp__demo__unknown', safeJson(step.args.args));
    }
  }

  private async tool(name: string, input: Record<string, unknown>): Promise<boolean> {
    const use: ToolUse = { id: `tu_${randomUUID().slice(0, 8)}`, name, input };
    this.messages.push({ type: 'tool_use', tool: use });

    const answer = await this.canUseTool(name, input);
    if (answer.behavior === 'deny') {
      this.messages.push({
        type: 'tool_result', toolUseId: use.id, isError: true,
        content: `Permission denied: ${answer.message}`,
      });
      await this.stream(`I could not run ${name}: ${answer.message}`);
      this.messages.push({
        type: 'result', isError: false, subtype: 'success',
        text: `Stopped: ${name} was denied.`, usdCost: this.cost, numTurns: this.turns,
      });
      return true;
    }

    try {
      const content = await this.execute(name, input);
      this.messages.push({ type: 'tool_result', toolUseId: use.id, isError: false, content });
    } catch (e) {
      this.messages.push({
        type: 'tool_result', toolUseId: use.id, isError: true,
        content: (e as Error).message,
      });
    }
    return false;
  }

  private async execute(name: string, input: Record<string, unknown>): Promise<string> {
    const cwd = this.opts.cwd;
    if (name === 'Write') {
      const p = containPath(cwd, String(input.file_path));
      mkdirSync(dirname(p), { recursive: true });
      writeFileSync(p, String(input.content ?? ''));
      return `Wrote ${relative(cwd, p)} (${String(input.content ?? '').length} bytes)`;
    }
    if (name === 'Read') {
      const p = containPath(cwd, String(input.file_path));
      if (!existsSync(p)) return `File not found: ${relative(cwd, p)}`;
      return readFileSync(p, 'utf8').slice(0, 4000);
    }
    if (name === 'Bash') {
      return await new Promise<string>((res) => {
        execFile('/bin/sh', ['-c', String(input.command)], { cwd, timeout: 20_000, maxBuffer: 1 << 20 },
          (err, stdout, stderr) => {
            const out = `${stdout}${stderr}`.trim();
            res(err && !out ? `exit ${(err as NodeJS.ErrnoException).code ?? 1}` : out || '(no output)');
          });
      });
    }
    if (name.startsWith('mcp__')) {
      const { mockMcpResult } = await import('../integrations/mock/tool-results.js');
      return mockMcpResult(name, input);
    }
    return `(mock) ${name} executed`;
  }

  /** Emit text in chunks so the UI shows a stream, not one block. */
  private async stream(text: string): Promise<void> {
    const words = text.split(' ');
    const chunks: string[] = [];
    for (let i = 0; i < words.length; i += 4) chunks.push(words.slice(i, i + 4).join(' '));
    for (const c of chunks) {
      if (this.aborted) break;
      this.messages.push({ type: 'text', text: (chunks[0] === c ? '' : ' ') + c, partial: true });
      await delay(Number(process.env.HARNESS_MOCK_DELAY_MS ?? 12));
    }
    this.messages.push({ type: 'text', text: '', partial: false });
  }
}

function safeJson(s: string | undefined): Record<string, unknown> {
  if (!s) return {};
  try { return JSON.parse(s) as Record<string, unknown>; } catch { return { raw: s }; }
}

const delay = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export class MockProvider implements AgentProvider {
  readonly name = 'mock';
  start(
    opts: ProviderStartOptions,
    canUseTool: (t: string, i: Record<string, unknown>) => Promise<PermissionAnswer>,
  ): AgentSession {
    return new MockSession(opts, canUseTool);
  }
}
