import { createHash, randomBytes } from 'node:crypto';

/**
 * MongoDB Atlas, two ways in: a connection string, or an Atlas Administration
 * API key. The connector offers both, so both are implemented here.
 *
 * Connection strings follow the driver specification
 * (mongodb/specifications, source/connection-string/connection-string-spec.md),
 * whose parsing algorithm is reproduced below step for step.
 *
 * The Administration API follows MongoDB's published OpenAPI document
 * (mongodb/openapi, openapi/v2.json). Both read in December 2026; see
 * docs/decisions.md for the citations.
 */

/* -------------------------------------------------------------------------- */
/* Connection strings                                                          */
/* -------------------------------------------------------------------------- */

export interface ParsedConnectionString {
  scheme: 'mongodb' | 'mongodb+srv';
  /** The host identifiers, already percent-decoded. Never empty. */
  hosts: string[];
  /** The username, percent-decoded. Null when the string carries no user info. */
  username: string | null;
  /** Whether a password was present. The password itself is never returned. */
  hasPassword: boolean;
  authDatabase: string | null;
  options: URLSearchParams;
}

/**
 * The spec's own algorithm, in its own order:
 *
 *  1. validate and remove the scheme prefix;
 *  2. split by the FIRST unescaped `/`;
 *  3. split the left side by the LAST unescaped `@`;
 *  4. validate and decode the user information;
 *  5. validate, split and decode the host identifiers;
 *  6. split the right side by the first unescaped `?`.
 *
 * "Last `@`", not first: a password may legally contain a percent-encoded one,
 * and the spec requires an exception when it contains an unescaped one.
 *
 * The password is deliberately not returned. The spec requires drivers to
 * replace the username and password when a connection string is printed, and
 * nothing here has a reason to hold it.
 */
export function parseConnectionString(uri: string): ParsedConnectionString {
  const scheme = uri.startsWith('mongodb+srv://')
    ? 'mongodb+srv'
    : uri.startsWith('mongodb://') ? 'mongodb' : null;
  if (!scheme) {
    throw new Error('a MongoDB connection string must start with mongodb:// or mongodb+srv://');
  }
  const rest = uri.slice(`${scheme}://`.length);

  // Step 2. The `/` of a percent-encoded UNIX socket path is `%2F`, so a
  // literal `/` here is always the delimiter.
  const slash = rest.indexOf('/');
  const authority = slash === -1 ? rest : rest.slice(0, slash);
  const tail = slash === -1 ? '' : rest.slice(slash + 1);

  // Step 3.
  const at = authority.lastIndexOf('@');
  const userInfo = at === -1 ? null : authority.slice(0, at);
  const hostPart = at === -1 ? authority : authority.slice(at + 1);

  // Step 4.
  let username: string | null = null;
  let hasPassword = false;
  if (userInfo !== null) {
    if (userInfo.includes('@')) {
      throw new Error('the user information contains an unescaped @; percent-encode it as %40');
    }
    const colons = userInfo.split(':').length - 1;
    if (colons > 1) {
      throw new Error('the user information contains more than one colon; percent-encode it as %3A');
    }
    const [rawUser, rawPass] = colons === 1 ? splitOnce(userInfo, ':') : [userInfo, undefined];
    username = decode(rawUser);
    hasPassword = rawPass !== undefined && rawPass.length > 0;
  }

  // Step 5.
  if (!hostPart) throw new Error('the connection string names no host');
  if (hostPart.includes('/')) {
    throw new Error('the host information contains an unescaped /; percent-encode it as %2F');
  }
  const hosts = hostPart.split(',').map(decode).filter((h) => h.length > 0);
  if (!hosts.length) throw new Error('the connection string names no host');
  // The SRV form resolves one name, so a host list or an explicit port is an
  // error rather than something to shrug at.
  if (scheme === 'mongodb+srv') {
    if (hosts.length > 1) throw new Error('mongodb+srv takes exactly one host');
    if (/:\d+$/.test(hosts[0]!)) throw new Error('mongodb+srv must not carry a port');
  }

  // Step 6.
  const q = tail.indexOf('?');
  const authDatabase = (q === -1 ? tail : tail.slice(0, q)) || null;
  const options = new URLSearchParams(q === -1 ? '' : tail.slice(q + 1));

  return { scheme, hosts, username: username || null, hasPassword, authDatabase, options };
}

function splitOnce(s: string, sep: string): [string, string] {
  const i = s.indexOf(sep);
  return [s.slice(0, i), s.slice(i + 1)];
}

function decode(s: string): string {
  try { return decodeURIComponent(s); } catch { return s; }
}

/* -------------------------------------------------------------------------- */
/* The Administration API                                                      */
/* -------------------------------------------------------------------------- */

/** The only server the OpenAPI document names. */
export const ATLAS_API = 'https://cloud.mongodb.com';

/**
 * Every operation declares its own versioned media type. A plain
 * `application/json` is not accepted; `listGroups` declares this one.
 */
export const ATLAS_ACCEPT = 'application/vnd.atlas.2023-01-01+json';

export interface AtlasGroup {
  id?: string;
  name?: string;
  orgId?: string;
  clusterCount?: number;
}

export interface AtlasGroups {
  results?: AtlasGroup[];
  totalCount?: number;
}

/**
 * A programmatic API key authenticates with HTTP Digest, which the OpenAPI
 * document names as the `DigestAuth` security scheme. Digest is a challenge
 * and a response: the first request is expected to come back 401 carrying a
 * `WWW-Authenticate` header, and the real request repeats it with the answer.
 *
 * The algorithm and qop come from the challenge rather than being assumed, so
 * a server that asks for SHA-256 gets SHA-256.
 */
export async function atlasGet(
  path: string, publicKey: string, privateKey: string, fetchImpl: typeof fetch = fetch,
): Promise<unknown> {
  const url = `${ATLAS_API}${path}`;
  const first = await fetchImpl(url, {
    headers: { accept: ATLAS_ACCEPT },
    signal: AbortSignal.timeout(20_000),
  });
  if (first.status !== 401) {
    // Either it answered without a challenge, or it refused for another
    // reason; both are handled by the caller.
    return await readJson(first, url);
  }
  const challenge = first.headers.get('www-authenticate');
  if (!challenge || !/^digest/i.test(challenge)) {
    throw new Error('Atlas did not offer digest authentication; check the API key');
  }
  const authorization = digestHeader(challenge, 'GET', path, publicKey, privateKey);
  const second = await fetchImpl(url, {
    headers: { accept: ATLAS_ACCEPT, authorization },
    signal: AbortSignal.timeout(20_000),
  });
  return await readJson(second, url);
}

async function readJson(res: Response, url: string): Promise<unknown> {
  if (res.status === 401) throw new Error('Atlas rejected the API key (401)');
  if (res.status === 403) throw new Error('the API key may not read projects (403)');
  if (!res.ok) throw new Error(`${url} -> ${res.status} ${res.statusText}`);
  return await res.json();
}

/** `key="value"` pairs from a `WWW-Authenticate: Digest ...` header. */
export function parseChallenge(header: string): Record<string, string> {
  const out: Record<string, string> = {};
  const body = header.replace(/^digest\s+/i, '');
  for (const m of body.matchAll(/([a-zA-Z0-9_-]+)\s*=\s*(?:"([^"]*)"|([^,\s]+))/g)) {
    out[m[1]!.toLowerCase()] = m[2] ?? m[3] ?? '';
  }
  return out;
}

/** RFC 7616: the Authorization header answering a digest challenge. */
export function digestHeader(
  challenge: string, method: string, uri: string, user: string, password: string,
  cnonce: string = randomBytes(8).toString('hex'), nc = '00000001',
): string {
  const c = parseChallenge(challenge);
  const realm = c.realm ?? '';
  const nonce = c.nonce ?? '';
  const opaque = c.opaque;
  const algorithm = (c.algorithm ?? 'MD5').toUpperCase();
  const hash = (s: string): string => createHash(
    algorithm.startsWith('SHA-256') ? 'sha256' : 'md5',
  ).update(s).digest('hex');

  let ha1 = hash(`${user}:${realm}:${password}`);
  // The -sess variants fold the nonces into HA1.
  if (algorithm.endsWith('-SESS')) ha1 = hash(`${ha1}:${nonce}:${cnonce}`);
  const ha2 = hash(`${method}:${uri}`);

  // `qop` may be offered as a list; `auth` is the only one that applies to a
  // request with no body digest.
  const qops = (c.qop ?? '').split(',').map((q) => q.trim()).filter(Boolean);
  const qop = qops.includes('auth') ? 'auth' : qops[0];

  const response = qop
    ? hash(`${ha1}:${nonce}:${nc}:${cnonce}:${qop}:${ha2}`)
    : hash(`${ha1}:${nonce}:${ha2}`);

  const parts = [
    `username="${user}"`, `realm="${realm}"`, `nonce="${nonce}"`, `uri="${uri}"`,
    `response="${response}"`,
  ];
  if (c.algorithm) parts.push(`algorithm=${c.algorithm}`);
  if (qop) parts.push(`qop=${qop}`, `nc=${nc}`, `cnonce="${cnonce}"`);
  if (opaque !== undefined) parts.push(`opaque="${opaque}"`);
  return `Digest ${parts.join(', ')}`;
}
