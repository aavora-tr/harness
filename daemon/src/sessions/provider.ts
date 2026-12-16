/**
 * The daemon never speaks the Agent SDK's message union directly. Both the
 * real SDK and the mock provider emit this normalized shape, which is what
 * the session state machine, the event store and the UI consume. Adding
 * another provider (Codex, say) means writing one more adapter.
 */

export interface ToolUse {
  id: string;
  name: string;
  input: Record<string, unknown>;
}

export type AgentMessage =
  | { type: 'init'; sessionId: string; model: string; slashCommands: string[]; tools: string[] }
  | { type: 'text'; text: string; partial?: boolean }
  | { type: 'thinking'; text: string }
  | { type: 'tool_use'; tool: ToolUse }
  | { type: 'tool_result'; toolUseId: string; content: string; isError: boolean }
  | { type: 'question'; text: string }
  | { type: 'result'; isError: boolean; subtype: string; text: string | null; usdCost: number | null; numTurns: number | null }
  | { type: 'error'; message: string };

export type PermissionAnswer =
  | { behavior: 'allow' }
  | { behavior: 'deny'; message: string };

export interface ProviderStartOptions {
  cwd: string;
  /** Agent name, the equivalent of `claude --agent <name>`. */
  agent: string | null;
  resume: string | null;
  maxTurns: number | null;
  maxBudgetUsd: number | null;
  allowedTools: string[];
  disallowedTools: string[];
  systemPromptAppend: string | null;
  mcpServers: Record<string, unknown>;
  env: Record<string, string>;
  /** Model auth: when 'local-claude' no API key is injected and the spawned
   *  Claude Code process uses whatever account is already signed in there. */
  modelAuth: 'local-claude' | 'api-key';
  /** On-call sessions scrub every tool result before the model sees it. */
  scrubToolResults: boolean;
  demo: boolean;
}

export interface AgentSession {
  /** Messages from the agent, in order, until the session ends. */
  messages: AsyncIterable<AgentMessage>;
  /** Queue a user turn. */
  send(text: string): void;
  /** Stop the current turn. */
  interrupt(): Promise<void>;
  /** Shut the session down. */
  stop(): Promise<void>;
}

export interface AgentProvider {
  readonly name: string;
  start(
    opts: ProviderStartOptions,
    canUseTool: (tool: string, input: Record<string, unknown>) => Promise<PermissionAnswer>,
  ): AgentSession;
}

/** A simple async queue used by every provider to hand messages to the runner. */
export class MessageQueue<T> implements AsyncIterable<T> {
  private readonly items: T[] = [];
  private resolvers: ((v: IteratorResult<T>) => void)[] = [];
  private done = false;

  push(item: T): void {
    if (this.done) return;
    const r = this.resolvers.shift();
    if (r) r({ value: item, done: false });
    else this.items.push(item);
  }

  end(): void {
    this.done = true;
    for (const r of this.resolvers) r({ value: undefined as never, done: true });
    this.resolvers = [];
  }

  [Symbol.asyncIterator](): AsyncIterator<T> {
    return {
      next: (): Promise<IteratorResult<T>> => {
        const item = this.items.shift();
        if (item !== undefined) return Promise.resolve({ value: item, done: false });
        if (this.done) return Promise.resolve({ value: undefined as never, done: true });
        return new Promise((resolve) => this.resolvers.push(resolve));
      },
    };
  }
}
