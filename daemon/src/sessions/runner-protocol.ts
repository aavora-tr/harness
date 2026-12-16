import type { AgentMessage, ProviderStartOptions } from './provider.js';

/** daemon -> runner */
export type ToRunner =
  | { t: 'start'; opts: ProviderStartOptions; provider: 'mock' | 'sdk' }
  | { t: 'prompt'; text: string }
  | { t: 'permission'; reqId: string; behavior: 'allow' | 'deny'; message?: string }
  | { t: 'interrupt' }
  | { t: 'stop' };

/** runner -> daemon */
export type FromRunner =
  | { t: 'ready' }
  | { t: 'msg'; msg: AgentMessage }
  | { t: 'permission.request'; reqId: string; tool: string; input: Record<string, unknown> }
  | { t: 'fatal'; message: string };

export function encode(v: unknown): string { return `${JSON.stringify(v)}\n`; }

/** Splits a byte stream into newline-delimited JSON values. */
export class NdjsonParser {
  private buf = '';
  push(chunk: string, onValue: (v: unknown) => void): void {
    this.buf += chunk;
    let i = this.buf.indexOf('\n');
    while (i >= 0) {
      const line = this.buf.slice(0, i).trim();
      this.buf = this.buf.slice(i + 1);
      if (line) {
        try { onValue(JSON.parse(line)); } catch { /* ignore a torn line */ }
      }
      i = this.buf.indexOf('\n');
    }
  }
}
