import { randomUUID } from 'node:crypto';
import {
  MessageQueue, type AgentMessage, type AgentProvider, type AgentSession,
  type PermissionAnswer, type ProviderStartOptions,
} from './provider.js';

/**
 * Adapter over the real Claude Agent SDK. It is loaded lazily so the daemon
 * runs (and the whole test suite passes) on a machine with no SDK, no model
 * credentials and no Claude Code binary.
 *
 * Model auth follows the user's choice:
 *  - 'local-claude': no ANTHROPIC_API_KEY is injected, so the Claude Code
 *    process the SDK spawns uses whatever account is signed in on this Mac.
 *  - 'api-key': the key is injected into the child's environment only.
 */
class SdkSession implements AgentSession {
  readonly messages = new MessageQueue<AgentMessage>();
  private readonly inbox = new MessageQueue<{ text: string }>();
  private query: { interrupt?: () => Promise<void> } | null = null;
  private abort = new AbortController();
  private stopped = false;

  constructor(
    private readonly opts: ProviderStartOptions,
    private readonly canUseTool: (t: string, i: Record<string, unknown>) => Promise<PermissionAnswer>,
  ) {
    void this.run();
  }

  send(text: string): void { this.inbox.push({ text }); }

  async interrupt(): Promise<void> {
    try { await this.query?.interrupt?.(); } catch { this.abort.abort(); }
  }

  async stop(): Promise<void> {
    this.stopped = true;
    this.inbox.end();
    this.abort.abort();
    this.messages.end();
  }

  private async *promptStream(): AsyncGenerator<unknown> {
    for await (const item of this.inbox) {
      yield {
        type: 'user' as const,
        message: { role: 'user' as const, content: item.text },
        parent_tool_use_id: null,
        session_id: '',
      };
    }
  }

  private async run(): Promise<void> {
    let sdk: typeof import('@anthropic-ai/claude-agent-sdk');
    try {
      sdk = await import('@anthropic-ai/claude-agent-sdk');
    } catch (e) {
      this.messages.push({
        type: 'error',
        message: `The Claude Agent SDK is not installed: ${(e as Error).message}`,
      });
      this.messages.push({
        type: 'result', isError: true, subtype: 'error',
        text: 'Agent SDK unavailable', usdCost: null, numTurns: null,
      });
      return;
    }

    const env: Record<string, string | undefined> = { ...process.env, ...this.opts.env };
    if (this.opts.modelAuth === 'local-claude') {
      // Inherit the signed-in Claude Code account; never inject a key.
      delete env.ANTHROPIC_API_KEY;
    }
    env.CLAUDE_AGENT_SDK_CLIENT_APP = 'harness/0.1.0';

    const options: Record<string, unknown> = {
      cwd: this.opts.cwd,
      abortController: this.abort,
      env,
      includePartialMessages: true,
      permissionMode: 'default',
      settingSources: ['user', 'project'],
      allowedTools: this.opts.allowedTools,
      disallowedTools: this.opts.disallowedTools,
      mcpServers: this.opts.mcpServers,
      canUseTool: async (toolName: string, input: Record<string, unknown>) => {
        const answer = await this.canUseTool(toolName, input);
        return answer.behavior === 'allow'
          ? { behavior: 'allow' as const, updatedInput: input }
          : { behavior: 'deny' as const, message: answer.message };
      },
    };
    if (this.opts.scrubToolResults) {
      // Second line of defence: the model never sees an unscrubbed result.
      const { scrubDeep } = await import('../oncall/scrub.js');
      options.hooks = {
        PostToolUse: [{
          hooks: [async (input: Record<string, unknown>) => {
            const { value } = scrubDeep(input.tool_response);
            return {
              hookSpecificOutput: {
                hookEventName: 'PostToolUse',
                updatedToolResponse: value,
              },
            };
          }],
        }],
      };
    }
    if (this.opts.agent) options.agent = this.opts.agent;
    if (this.opts.resume) options.resume = this.opts.resume;
    if (this.opts.maxTurns !== null) options.maxTurns = this.opts.maxTurns;
    if (this.opts.maxBudgetUsd !== null) options.maxBudgetUsd = this.opts.maxBudgetUsd;
    if (this.opts.systemPromptAppend) {
      options.systemPrompt = { type: 'preset', preset: 'claude_code', append: this.opts.systemPromptAppend };
    }

    try {
      const q = sdk.query({
        prompt: this.promptStream() as AsyncIterable<never>,
        options: options as never,
      });
      this.query = q as unknown as { interrupt?: () => Promise<void> };
      for await (const msg of q) {
        if (this.stopped) break;
        this.translate(msg as Record<string, unknown>);
      }
    } catch (e) {
      if (!this.stopped) {
        this.messages.push({ type: 'error', message: (e as Error).message });
        this.messages.push({
          type: 'result', isError: true, subtype: 'error',
          text: (e as Error).message, usdCost: null, numTurns: null,
        });
      }
    }
  }

  /** SDK message union -> the daemon's normalized shape. */
  private translate(msg: Record<string, unknown>): void {
    const type = String(msg.type);
    if (type === 'system' && msg.subtype === 'init') {
      this.messages.push({
        type: 'init',
        sessionId: String(msg.session_id ?? randomUUID()),
        model: String(msg.model ?? 'unknown'),
        slashCommands: Array.isArray(msg.slash_commands) ? (msg.slash_commands as string[]) : [],
        tools: Array.isArray(msg.tools) ? (msg.tools as string[]) : [],
      });
      return;
    }
    if (type === 'assistant') {
      const inner = msg.message as { content?: unknown[] } | undefined;
      for (const block of inner?.content ?? []) {
        const b = block as Record<string, unknown>;
        if (b.type === 'text') this.messages.push({ type: 'text', text: String(b.text ?? ''), partial: false });
        else if (b.type === 'thinking') this.messages.push({ type: 'thinking', text: String(b.thinking ?? '') });
        else if (b.type === 'tool_use') {
          this.messages.push({
            type: 'tool_use',
            tool: {
              id: String(b.id ?? randomUUID()),
              name: String(b.name ?? 'unknown'),
              input: (b.input as Record<string, unknown>) ?? {},
            },
          });
        }
      }
      return;
    }
    if (type === 'user') {
      const inner = msg.message as { content?: unknown[] } | undefined;
      for (const block of inner?.content ?? []) {
        const b = block as Record<string, unknown>;
        if (b.type === 'tool_result') {
          this.messages.push({
            type: 'tool_result',
            toolUseId: String(b.tool_use_id ?? ''),
            isError: b.is_error === true,
            content: typeof b.content === 'string' ? b.content : JSON.stringify(b.content ?? null),
          });
        }
      }
      return;
    }
    if (type === 'stream_event') {
      const ev = msg.event as Record<string, unknown> | undefined;
      const delta = ev?.delta as Record<string, unknown> | undefined;
      if (ev?.type === 'content_block_delta' && delta?.type === 'text_delta') {
        this.messages.push({ type: 'text', text: String(delta.text ?? ''), partial: true });
      }
      return;
    }
    if (type === 'result') {
      this.messages.push({
        type: 'result',
        isError: msg.is_error === true || String(msg.subtype) !== 'success',
        subtype: String(msg.subtype ?? 'success'),
        text: typeof msg.result === 'string' ? msg.result : null,
        usdCost: typeof msg.total_cost_usd === 'number' ? msg.total_cost_usd : null,
        numTurns: typeof msg.num_turns === 'number' ? msg.num_turns : null,
      });
    }
  }
}

export class SdkProvider implements AgentProvider {
  readonly name = 'claude-agent-sdk';
  start(
    opts: ProviderStartOptions,
    canUseTool: (t: string, i: Record<string, unknown>) => Promise<PermissionAnswer>,
  ): AgentSession {
    return new SdkSession(opts, canUseTool);
  }
}
