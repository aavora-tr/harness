import type { MethodName, ParamsOf, ResultOf, NotificationName } from '@harness/protocol';

type Pending = { resolve: (v: unknown) => void; reject: (e: Error) => void };

export type ConnState = 'connecting' | 'open' | 'closed';

/**
 * JSON-RPC over the daemon's loopback WebSocket. The token comes from the
 * URL the daemon printed, so the page needs no other credential.
 */
export class Rpc {
  private ws: WebSocket | null = null;
  private seq = 0;
  private readonly pending = new Map<number, Pending>();
  private readonly listeners = new Map<string, Set<(p: never) => void>>();
  private readonly stateListeners = new Set<(s: ConnState) => void>();
  private reconnectDelay = 400;
  private closedByUs = false;

  state: ConnState = 'connecting';

  constructor(private readonly token: string) {}

  connect(): void {
    this.closedByUs = false;
    const proto = location.protocol === 'https:' ? 'wss' : 'ws';
    const ws = new WebSocket(`${proto}://${location.host}/ws?token=${encodeURIComponent(this.token)}`);
    this.ws = ws;
    this.setState('connecting');

    ws.onopen = () => {
      this.reconnectDelay = 400;
      this.setState('open');
    };
    ws.onclose = () => {
      this.setState('closed');
      for (const [, p] of this.pending) p.reject(new Error('the connection closed'));
      this.pending.clear();
      if (!this.closedByUs) {
        setTimeout(() => this.connect(), this.reconnectDelay);
        this.reconnectDelay = Math.min(this.reconnectDelay * 1.7, 5000);
      }
    };
    ws.onerror = () => { /* onclose does the work */ };
    ws.onmessage = (ev: MessageEvent<string>) => {
      let msg: { id?: number; result?: unknown; error?: { message: string }; method?: string; params?: unknown };
      try { msg = JSON.parse(ev.data) as typeof msg; } catch { return; }

      if (typeof msg.id === 'number') {
        const p = this.pending.get(msg.id);
        if (!p) return;
        this.pending.delete(msg.id);
        if (msg.error) p.reject(new Error(msg.error.message));
        else p.resolve(msg.result);
        return;
      }
      if (msg.method) {
        for (const fn of this.listeners.get(msg.method) ?? []) (fn as (p: unknown) => void)(msg.params);
      }
    };
  }

  disconnect(): void { this.closedByUs = true; this.ws?.close(); }

  private setState(s: ConnState): void {
    this.state = s;
    for (const fn of this.stateListeners) fn(s);
  }

  onState(fn: (s: ConnState) => void): () => void {
    this.stateListeners.add(fn);
    return () => this.stateListeners.delete(fn);
  }

  on<N extends NotificationName>(name: N, fn: (p: never) => void): () => void {
    const set = this.listeners.get(name) ?? new Set();
    this.listeners.set(name, set);
    set.add(fn);
    return () => set.delete(fn);
  }

  call<M extends MethodName>(method: M, params?: ParamsOf<M>): Promise<ResultOf<M>> {
    return new Promise<ResultOf<M>>((resolve, reject) => {
      const ws = this.ws;
      if (!ws || ws.readyState !== WebSocket.OPEN) {
        reject(new Error('not connected to the daemon'));
        return;
      }
      const id = ++this.seq;
      this.pending.set(id, { resolve: resolve as (v: unknown) => void, reject });
      ws.send(JSON.stringify({ jsonrpc: '2.0', id, method, params: params ?? {} }));
      setTimeout(() => {
        if (this.pending.delete(id)) reject(new Error(`${method} timed out`));
      }, 120_000);
    });
  }
}

export function tokenFromUrl(): string {
  const url = new URL(location.href);
  const fromQuery = url.searchParams.get('token');
  if (fromQuery) {
    sessionStorage.setItem('harness.token', fromQuery);
    // Keep the token out of the visible address bar and out of history.
    url.searchParams.delete('token');
    history.replaceState(null, '', url.toString());
    return fromQuery;
  }
  return sessionStorage.getItem('harness.token') ?? '';
}
