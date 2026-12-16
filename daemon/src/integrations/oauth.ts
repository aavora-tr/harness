import { createServer } from 'node:http';
import { randomBytes, createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import { IS_MAC } from '../paths.js';

/**
 * OAuth 2.1 for remote MCP servers: discovery, dynamic client registration,
 * PKCE and a loopback redirect on 127.0.0.1. Tokens go straight to the
 * secret store; nothing is written to disk here.
 *
 * Not every server supports dynamic registration. When registration fails the
 * caller falls back to the token paste field, which is why connect() offers
 * both methods on every card.
 */

export interface OAuthTokens {
  accessToken: string;
  refreshToken: string | null;
  expiresAt: number | null;
  tokenEndpoint: string;
  clientId: string;
  clientSecret: string | null;
}

interface ServerMetadata {
  authorization_endpoint: string;
  token_endpoint: string;
  registration_endpoint?: string;
  code_challenge_methods_supported?: string[];
}

const b64url = (b: Buffer): string =>
  b.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

async function fetchJson(url: string, init?: RequestInit): Promise<unknown> {
  const res = await fetch(url, { ...init, signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(`${url} -> ${res.status} ${res.statusText}`);
  return await res.json();
}

/** Try the standard discovery documents, in the order the spec prefers. */
export async function discover(mcpUrl: string): Promise<ServerMetadata> {
  const base = new URL(mcpUrl);
  const origin = `${base.protocol}//${base.host}`;
  const candidates = [
    `${origin}/.well-known/oauth-authorization-server`,
    `${origin}/.well-known/openid-configuration`,
  ];
  // The protected-resource document can point at a different auth server.
  try {
    const pr = await fetchJson(`${origin}/.well-known/oauth-protected-resource`) as
      { authorization_servers?: string[] };
    const first = pr.authorization_servers?.[0];
    if (first) candidates.unshift(`${first.replace(/\/$/, '')}/.well-known/oauth-authorization-server`);
  } catch { /* optional */ }

  const errors: string[] = [];
  for (const url of candidates) {
    try {
      const meta = await fetchJson(url) as ServerMetadata;
      if (meta.authorization_endpoint && meta.token_endpoint) return meta;
    } catch (e) {
      errors.push((e as Error).message);
    }
  }
  throw new Error(`no OAuth metadata at ${origin}: ${errors.join('; ')}`);
}

async function register(
  meta: ServerMetadata, redirectUri: string, clientName: string,
): Promise<{ client_id: string; client_secret?: string }> {
  if (!meta.registration_endpoint) throw new Error('the server does not offer dynamic client registration');
  return await fetchJson(meta.registration_endpoint, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      client_name: clientName,
      redirect_uris: [redirectUri],
      grant_types: ['authorization_code', 'refresh_token'],
      response_types: ['code'],
      token_endpoint_auth_method: 'none',
    }),
  }) as { client_id: string; client_secret?: string };
}

function openBrowser(url: string): void {
  const cmd = IS_MAC ? 'open' : 'xdg-open';
  execFile(cmd, [url], () => { /* the user can paste the URL instead */ });
}

/** Runs the whole flow and resolves with tokens, or rejects with why not. */
export async function authorize(opts: {
  mcpUrl: string;
  clientName: string;
  scope?: string;
  timeoutMs?: number;
  onUrl?: (url: string) => void;
}): Promise<OAuthTokens> {
  const meta = await discover(opts.mcpUrl);

  const verifier = b64url(randomBytes(32));
  const challenge = b64url(createHash('sha256').update(verifier).digest());
  const state = b64url(randomBytes(16));

  const { port, waitForCode, close } = await loopbackReceiver(state, opts.timeoutMs ?? 300_000);
  const redirectUri = `http://127.0.0.1:${port}/callback`;

  let clientId: string;
  let clientSecret: string | null = null;
  try {
    const reg = await register(meta, redirectUri, opts.clientName);
    clientId = reg.client_id;
    clientSecret = reg.client_secret ?? null;
  } catch (e) {
    close();
    throw new Error(`dynamic client registration failed, so use a token instead: ${(e as Error).message}`);
  }

  const authUrl = new URL(meta.authorization_endpoint);
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('client_id', clientId);
  authUrl.searchParams.set('redirect_uri', redirectUri);
  authUrl.searchParams.set('state', state);
  authUrl.searchParams.set('code_challenge', challenge);
  authUrl.searchParams.set('code_challenge_method', 'S256');
  if (opts.scope) authUrl.searchParams.set('scope', opts.scope);

  opts.onUrl?.(authUrl.toString());
  openBrowser(authUrl.toString());

  try {
    const code = await waitForCode();
    const body = new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: redirectUri,
      client_id: clientId,
      code_verifier: verifier,
    });
    if (clientSecret) body.set('client_secret', clientSecret);

    const tok = await fetchJson(meta.token_endpoint, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    }) as { access_token: string; refresh_token?: string; expires_in?: number };

    return {
      accessToken: tok.access_token,
      refreshToken: tok.refresh_token ?? null,
      expiresAt: tok.expires_in ? Date.now() + tok.expires_in * 1000 : null,
      tokenEndpoint: meta.token_endpoint,
      clientId,
      clientSecret,
    };
  } finally {
    close();
  }
}

/** Refresh shortly before expiry so a session never starts with a dead token. */
export async function refresh(tokens: OAuthTokens): Promise<OAuthTokens> {
  if (!tokens.refreshToken) throw new Error('no refresh token');
  const body = new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: tokens.refreshToken,
    client_id: tokens.clientId,
  });
  if (tokens.clientSecret) body.set('client_secret', tokens.clientSecret);
  const tok = await fetchJson(tokens.tokenEndpoint, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  }) as { access_token: string; refresh_token?: string; expires_in?: number };
  return {
    ...tokens,
    accessToken: tok.access_token,
    refreshToken: tok.refresh_token ?? tokens.refreshToken,
    expiresAt: tok.expires_in ? Date.now() + tok.expires_in * 1000 : null,
  };
}

export function needsRefresh(tokens: OAuthTokens, skewMs = 60_000): boolean {
  return tokens.expiresAt !== null && Date.now() > tokens.expiresAt - skewMs;
}

async function loopbackReceiver(
  expectedState: string, timeoutMs: number,
): Promise<{ port: number; waitForCode(): Promise<string>; close(): void }> {
  let resolve!: (code: string) => void;
  let reject!: (e: Error) => void;
  const promise = new Promise<string>((res, rej) => { resolve = res; reject = rej; });

  const server = createServer((req, res) => {
    const url = new URL(req.url ?? '/', 'http://127.0.0.1');
    if (url.pathname !== '/callback') { res.writeHead(404).end(); return; }
    const err = url.searchParams.get('error');
    const code = url.searchParams.get('code');
    const state = url.searchParams.get('state');

    const page = (title: string, body: string) =>
      `<!doctype html><meta charset="utf-8"><title>${title}</title>
       <body style="font:15px -apple-system,system-ui,sans-serif;padding:3rem;max-width:32rem">
       <h1 style="font-size:1.1rem">${title}</h1><p>${body}</p></body>`;

    if (err) {
      res.writeHead(400, { 'content-type': 'text/html' }).end(page('Connection failed', err));
      reject(new Error(`the authorisation server returned "${err}"`));
      return;
    }
    if (state !== expectedState) {
      res.writeHead(400, { 'content-type': 'text/html' }).end(page('Connection failed', 'State did not match.'));
      reject(new Error('OAuth state did not match; the flow was abandoned'));
      return;
    }
    if (!code) {
      res.writeHead(400, { 'content-type': 'text/html' }).end(page('Connection failed', 'No code returned.'));
      reject(new Error('no authorisation code returned'));
      return;
    }
    res.writeHead(200, { 'content-type': 'text/html' })
      .end(page('Connected', 'You can close this tab and go back to Harness.'));
    resolve(code);
  });

  const port = await new Promise<number>((res) => {
    server.listen(0, '127.0.0.1', () => {
      const a = server.address();
      res(typeof a === 'object' && a ? a.port : 0);
    });
  });

  const timer = setTimeout(() => reject(new Error('timed out waiting for the browser')), timeoutMs);
  timer.unref();

  return {
    port,
    waitForCode: () => promise,
    close: () => { clearTimeout(timer); server.close(); },
  };
}
