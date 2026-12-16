import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { WebSocketServer, type WebSocket } from 'ws';
import { readFileSync, writeFileSync, existsSync, statSync } from 'node:fs';
import { join, normalize, extname, resolve } from 'node:path';
import { timingSafeEqual } from 'node:crypto';
import { RpcRequest, ErrorCodes, type NotificationName } from '@harness/protocol';
import type { Daemon } from './core.js';
import { daemonInfoPath, harnessHome } from './paths.js';
import type { Handlers } from './handlers.js';

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.map': 'application/json',
};

function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ab.length !== bb.length) return false;
  return timingSafeEqual(ab, bb);
}

export interface ServerHandle {
  port: number;
  url: string;
  close(): Promise<void>;
}

export async function startServer(
  daemon: Daemon,
  handlers: Handlers,
  opts: { port?: number; webRoot?: string; writeInfo?: boolean } = {},
): Promise<ServerHandle> {
  const webRoot = opts.webRoot ?? resolve(harnessHome(), 'web');
  const clients = new Set<WebSocket>();

  const http = createServer((req, res) => serveStatic(req, res, webRoot));
  const wss = new WebSocketServer({ noServer: true });

  http.on('upgrade', (req, socket, head) => {
    const url = new URL(req.url ?? '/', 'http://127.0.0.1');
    // A native client sends the token on the upgrade, where it cannot end up
    // in a logged URL. A browser cannot set headers on a WebSocket, so the
    // query parameter stays for the web client, which strips it from the
    // address bar as soon as it has it.
    const header = req.headers.authorization ?? '';
    const bearer = header.toLowerCase().startsWith('bearer ') ? header.slice(7).trim() : '';
    const token = bearer || url.searchParams.get('token') || '';
    if (!safeEqual(token, daemon.token)) {
      daemon.log.warn({ ip: req.socket.remoteAddress }, 'rejected websocket: bad token');
      socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
      socket.destroy();
      return;
    }
    wss.handleUpgrade(req, socket, head, (ws) => wss.emit('connection', ws, req));
  });

  wss.on('connection', (ws: WebSocket) => {
    clients.add(ws);
    daemon.log.info({ clients: clients.size }, 'client connected');
    ws.on('close', () => {
      clients.delete(ws);
      daemon.log.info({ clients: clients.size }, 'client disconnected');
    });
    ws.on('message', (data) => { void handleMessage(ws, data.toString()); });
  });

  async function handleMessage(ws: WebSocket, raw: string): Promise<void> {
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      ws.send(JSON.stringify({
        jsonrpc: '2.0', id: null,
        error: { code: ErrorCodes.parseError, message: 'invalid JSON' },
      }));
      return;
    }
    const req = RpcRequest.safeParse(parsed);
    if (!req.success) {
      ws.send(JSON.stringify({
        jsonrpc: '2.0', id: (parsed as { id?: unknown })?.id ?? null,
        error: { code: ErrorCodes.invalidRequest, message: 'not a JSON-RPC 2.0 request' },
      }));
      return;
    }
    const { id, method, params } = req.data;
    try {
      const result = await handlers.dispatch(method, params);
      ws.send(JSON.stringify({ jsonrpc: '2.0', id, result }));
    } catch (e) {
      const err = e as { code?: number; message?: string; data?: unknown };
      daemon.log.warn({ method, err: err.message }, 'rpc failed');
      ws.send(JSON.stringify({
        jsonrpc: '2.0', id,
        error: {
          code: typeof err.code === 'number' ? err.code : ErrorCodes.internalError,
          message: err.message ?? 'internal error',
          data: err.data,
        },
      }));
    }
  }

  // Fan every notification out to all clients.
  daemon.bus.onAny((name: NotificationName, payload: unknown) => {
    const msg = JSON.stringify({ jsonrpc: '2.0', method: name, params: payload });
    for (const ws of clients) {
      if (ws.readyState === ws.OPEN) ws.send(msg);
    }
  });

  const port = await new Promise<number>((res, rej) => {
    http.once('error', rej);
    http.listen(opts.port ?? 0, '127.0.0.1', () => {
      const addr = http.address();
      res(typeof addr === 'object' && addr ? addr.port : 0);
    });
  });

  const url = `http://127.0.0.1:${port}/?token=${daemon.token}`;

  if (opts.writeInfo !== false) {
    writeFileSync(
      daemonInfoPath(),
      JSON.stringify({ port, token: daemon.token, pid: process.pid, startedAt: daemon.startedAt }, null, 2),
      { mode: 0o600 },
    );
  }

  daemon.log.info({ port }, 'daemon listening on loopback');

  return {
    port,
    url,
    async close() {
      for (const ws of clients) ws.terminate();
      wss.close();
      await new Promise<void>((r) => http.close(() => r()));
    },
  };
}

function serveStatic(req: IncomingMessage, res: ServerResponse, root: string): void {
  const url = new URL(req.url ?? '/', 'http://127.0.0.1');
  let pathname = decodeURIComponent(url.pathname);
  if (pathname === '/' || pathname === '') pathname = '/index.html';

  // Contain path traversal: resolve, then require the result to stay in root.
  const candidate = normalize(join(root, pathname));
  if (!candidate.startsWith(normalize(root))) {
    res.writeHead(403).end('forbidden');
    return;
  }
  let file = candidate;
  if (!existsSync(file) || !statSync(file).isFile()) {
    // Single-page app: unknown routes fall back to index.html.
    file = join(root, 'index.html');
    if (!existsSync(file)) {
      res.writeHead(404, { 'content-type': 'text/plain' })
        .end('Harness web client is not built. Run: pnpm --filter @harness/web build');
      return;
    }
  }
  res.writeHead(200, {
    'content-type': MIME[extname(file)] ?? 'application/octet-stream',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
  }).end(readFileSync(file));
}
