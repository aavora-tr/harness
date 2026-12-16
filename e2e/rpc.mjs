// A direct JSON-RPC client to the running daemon, so a browser assertion can be
// corroborated against the real server state rather than the UI's view of it.
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const require_ = createRequire(import.meta.url);
const WebSocket = require_(join(here, '../daemon/node_modules/ws'));

const info = JSON.parse(readFileSync(join(process.env.HARNESS_HOME, 'daemon.json'), 'utf8'));

let ws = null;
let nextId = 0;
const pending = new Map();
const notes = [];

function connect() {
  if (ws) return ws;
  ws = new Promise((resolve, reject) => {
    const sock = new WebSocket(`ws://127.0.0.1:${info.port}/ws?token=${info.token}`);
    sock.on('open', () => resolve(sock));
    sock.on('error', reject);
    sock.on('message', (d) => {
      const m = JSON.parse(d.toString());
      if (m.id != null && pending.has(m.id)) {
        const p = pending.get(m.id);
        pending.delete(m.id);
        m.error ? p.rej(new Error(`${m.error.code}: ${m.error.message}`)) : p.res(m.result);
      } else if (m.method) {
        notes.push(m);
      }
    });
  });
  return ws;
}

export async function call(method, params = {}) {
  const sock = await connect();
  const id = ++nextId;
  return new Promise((res, rej) => {
    pending.set(id, { res, rej });
    sock.send(JSON.stringify({ jsonrpc: '2.0', id, method, params }));
    setTimeout(() => {
      if (pending.delete(id)) rej(new Error(`${method} timed out`));
    }, 30000);
  });
}

/** Notifications seen since the client connected, newest last. */
export const notifications = () => notes.slice();
export const notificationsOf = (method) => notes.filter((n) => n.method === method);

export async function closeRpc() {
  if (!ws) return;
  (await ws).close();
  ws = null;
}
