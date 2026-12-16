import { MockProvider } from './mock-provider.js';
import { SdkProvider } from './sdk-provider.js';
import type { FromRunner, ToRunner } from './runner-protocol.js';
import type { AgentProvider, AgentSession, PermissionAnswer } from './provider.js';

/**
 * The runner's logic, independent of how it talks to the daemon. The child
 * process wires it to stdio; tests wire it straight to a callback.
 */
export class RunnerCore {
  private session: AgentSession | null = null;
  private readonly pending = new Map<string, (a: PermissionAnswer) => void>();
  private seq = 0;

  constructor(private readonly send: (m: FromRunner) => void) {}

  handle(msg: ToRunner): void {
    switch (msg.t) {
      case 'start': {
        const provider: AgentProvider = msg.provider === 'sdk' ? new SdkProvider() : new MockProvider();
        this.session = provider.start(msg.opts, (tool, input) => this.ask(tool, input));
        void (async () => {
          try {
            for await (const m of this.session!.messages) this.send({ t: 'msg', msg: m });
          } catch (e) {
            this.send({ t: 'fatal', message: (e as Error).message });
          }
        })();
        this.send({ t: 'ready' });
        break;
      }
      case 'prompt':
        this.session?.send(msg.text);
        break;
      case 'permission': {
        const resolve = this.pending.get(msg.reqId);
        if (resolve) {
          this.pending.delete(msg.reqId);
          resolve(msg.behavior === 'allow'
            ? { behavior: 'allow' }
            : { behavior: 'deny', message: msg.message ?? 'denied by policy' });
        }
        break;
      }
      case 'interrupt':
        void this.session?.interrupt();
        break;
      case 'stop':
        void this.session?.stop();
        break;
    }
  }

  private ask(tool: string, input: Record<string, unknown>): Promise<PermissionAnswer> {
    const reqId = `p${++this.seq}`;
    return new Promise<PermissionAnswer>((resolve) => {
      this.pending.set(reqId, resolve);
      this.send({ t: 'permission.request', reqId, tool, input });
    });
  }
}
