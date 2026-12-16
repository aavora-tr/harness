import { describe, it, expect, afterEach } from 'vitest';
import { createServer, type Server } from 'node:http';
import { AddressInfo } from 'node:net';
import { createHash } from 'node:crypto';
import {
  parseConnectionString, digestHeader, parseChallenge, atlasGet,
  ATLAS_API, ATLAS_ACCEPT,
} from './atlas.js';

/**
 * Connection strings follow the driver specification
 * (mongodb/specifications, connection-string-spec.md), whose worked example is
 * used verbatim below. The Administration API follows MongoDB's published
 * OpenAPI document (mongodb/openapi, openapi/v2.json): one server, a versioned
 * Accept header, and HTTP Digest.
 *
 * What this cannot prove: that cloud.mongodb.com behaves as its own document
 * says. That needs a real key.
 */

describe('parsing a MongoDB connection string', () => {
  it('rejects anything that is not one of the two schemes', () => {
    expect(() => parseConnectionString('https://example.com')).toThrow(/mongodb:\/\//);
    expect(() => parseConnectionString('mongo://a')).toThrow(/mongodb:\/\//);
  });

  it('follows the specification\'s own worked example', () => {
    // From the spec: the password is `bar:` once decoded, and the second host
    // is a UNIX socket path.
    const p = parseConnectionString(
      'mongodb://foo:bar%3A@mongodb.example.com,%2Ftmp%2Fmongodb-27018.sock/admin?w=1',
    );
    expect(p.scheme).toBe('mongodb');
    expect(p.username).toBe('foo');
    expect(p.hasPassword).toBe(true);
    expect(p.hosts).toEqual(['mongodb.example.com', '/tmp/mongodb-27018.sock']);
    expect(p.authDatabase).toBe('admin');
    expect(p.options.get('w')).toBe('1');
  });

  it('reads the host when there is no user information at all', () => {
    // The old regex looked for an `@` and reported "unknown host" without one.
    const p = parseConnectionString('mongodb://localhost:27017/app');
    expect(p.hosts).toEqual(['localhost:27017']);
    expect(p.username).toBeNull();
    expect(p.hasPassword).toBe(false);
  });

  it('splits on the LAST unescaped @, not the first', () => {
    const p = parseConnectionString('mongodb://user:p%40ss@real.example.com/db');
    expect(p.hosts).toEqual(['real.example.com']);
    expect(p.username).toBe('user');
  });

  it('refuses user information the spec says must be escaped', () => {
    expect(() => parseConnectionString('mongodb://a@b:pass@host/db')).toThrow(/unescaped @/);
    expect(() => parseConnectionString('mongodb://anne:bob:pass@host/db')).toThrow(/more than one colon/);
  });

  it('holds mongodb+srv to one host and no port', () => {
    const p = parseConnectionString('mongodb+srv://u:p@cluster0.ab12c.mongodb.net/?retryWrites=true');
    expect(p.hosts).toEqual(['cluster0.ab12c.mongodb.net']);
    expect(p.options.get('retryWrites')).toBe('true');
    expect(() => parseConnectionString('mongodb+srv://u:p@a.net,b.net/')).toThrow(/exactly one host/);
    expect(() => parseConnectionString('mongodb+srv://u:p@a.net:27017/')).toThrow(/must not carry a port/);
  });

  it('never hands back the password', () => {
    const p = parseConnectionString('mongodb://user:hunter2@host/db');
    expect(JSON.stringify(p)).not.toContain('hunter2');
    expect(p.hasPassword).toBe(true);
  });

  it('insists on a host', () => {
    expect(() => parseConnectionString('mongodb://user:pass@/db')).toThrow(/no host/);
  });
});

describe('answering an Atlas digest challenge', () => {
  it('reads the parts of a challenge header', () => {
    const c = parseChallenge('Digest realm="MMS Public API", domain="", nonce="abc", algorithm=MD5, qop="auth", stale=false');
    expect(c).toMatchObject({ realm: 'MMS Public API', nonce: 'abc', algorithm: 'MD5', qop: 'auth' });
  });

  it('computes the RFC 7616 response for MD5 with qop=auth', () => {
    const header = digestHeader(
      'Digest realm="MMS Public API", nonce="NONCE", qop="auth", algorithm=MD5',
      'GET', '/api/atlas/v2/groups', 'pubkey', 'privkey', 'CNONCE', '00000001',
    );
    const md5 = (s: string) => createHash('md5').update(s).digest('hex');
    const ha1 = md5('pubkey:MMS Public API:privkey');
    const ha2 = md5('GET:/api/atlas/v2/groups');
    const expected = md5(`${ha1}:NONCE:00000001:CNONCE:auth:${ha2}`);
    expect(header).toContain(`response="${expected}"`);
    expect(header).toContain('qop=auth');
    expect(header).toContain('nc=00000001');
    expect(header).toContain('username="pubkey"');
    // The private key is the secret; it must never appear in the header.
    expect(header).not.toContain('privkey');
  });

  it('takes the algorithm from the challenge rather than assuming MD5', () => {
    const header = digestHeader(
      'Digest realm="r", nonce="N", qop="auth", algorithm=SHA-256',
      'GET', '/p', 'u', 'p', 'C', '00000001',
    );
    const sha = (s: string) => createHash('sha256').update(s).digest('hex');
    const ha1 = sha('u:r:p');
    const ha2 = sha('GET:/p');
    expect(header).toContain(`response="${sha(`${ha1}:N:00000001:C:auth:${ha2}`)}"`);
    expect(header).toContain('algorithm=SHA-256');
  });

  it('falls back to the RFC 2069 form when the server offers no qop', () => {
    const header = digestHeader('Digest realm="r", nonce="N"', 'GET', '/p', 'u', 'p', 'C');
    const md5 = (s: string) => createHash('md5').update(s).digest('hex');
    expect(header).toContain(`response="${md5(`${md5('u:r:p')}:N:${md5('GET:/p')}`)}"`);
    expect(header).not.toContain('qop=');
  });
});

let server: Server | null = null;
afterEach(() => { server?.close(); server = null; });

describe('calling the Atlas Administration API', () => {
  it('challenges, answers, and sends the versioned Accept header', async () => {
    const seen: { auth: string | undefined; accept: string | undefined; url: string }[] = [];
    server = createServer((req, res) => {
      seen.push({ auth: req.headers.authorization, accept: req.headers.accept, url: req.url ?? '' });
      if (!req.headers.authorization) {
        res.writeHead(401, {
          'www-authenticate': 'Digest realm="MMS Public API", nonce="N1", qop="auth", algorithm=MD5',
        });
        res.end();
        return;
      }
      res.writeHead(200, { 'content-type': ATLAS_ACCEPT });
      res.end(JSON.stringify({ results: [{ id: 'g1', name: 'Prod', orgId: 'o1' }], totalCount: 1 }));
    });
    await new Promise<void>((r) => server!.listen(0, '127.0.0.1', r));
    const { port } = server!.address() as AddressInfo;
    const realFetch = globalThis.fetch;
    const patched = ((input: RequestInfo | URL, init?: RequestInit) =>
      realFetch(String(input).replace(ATLAS_API, `http://127.0.0.1:${port}`), init)) as typeof fetch;

    const body = await atlasGet('/api/atlas/v2/groups', 'pub', 'priv', patched) as
      { results: { name: string }[] };

    // Two requests: the challenge and the answer.
    expect(seen).toHaveLength(2);
    expect(seen[0]!.auth).toBeUndefined();
    expect(seen[1]!.auth).toMatch(/^Digest /);
    // A plain application/json is not accepted by this API: every operation
    // declares its own versioned media type, and listGroups declares this one.
    expect(ATLAS_ACCEPT).toBe('application/vnd.atlas.2023-01-01+json');
    expect(seen[0]!.accept).toBe('application/vnd.atlas.2023-01-01+json');
    expect(seen[1]!.accept).toBe('application/vnd.atlas.2023-01-01+json');
    expect(seen[1]!.url).toBe('/api/atlas/v2/groups');
    expect(body.results[0]!.name).toBe('Prod');
    expect(ATLAS_API).toBe('https://cloud.mongodb.com');
  });

  it('says plainly when the key is refused', async () => {
    server = createServer((req, res) => {
      if (!req.headers.authorization) {
        res.writeHead(401, { 'www-authenticate': 'Digest realm="r", nonce="N", qop="auth"' });
        res.end();
        return;
      }
      res.writeHead(401);
      res.end('{}');
    });
    await new Promise<void>((r) => server!.listen(0, '127.0.0.1', r));
    const { port } = server!.address() as AddressInfo;
    const realFetch = globalThis.fetch;
    const patched = ((input: RequestInfo | URL, init?: RequestInit) =>
      realFetch(String(input).replace(ATLAS_API, `http://127.0.0.1:${port}`), init)) as typeof fetch;
    await expect(atlasGet('/api/atlas/v2/groups', 'pub', 'bad', patched))
      .rejects.toThrow(/rejected the API key/);
  });
});
