import { describe, it, expect } from 'vitest';
import { scrub, scrubDeep, looksLikeSecret, shannonEntropy } from './scrub.js';
import { FIXTURE_SECRETS, demoLogLines } from '../integrations/mock/fixtures.js';

describe('scrubber', () => {
  it('removes every fixture secret', () => {
    const text = Object.values(FIXTURE_SECRETS).join(' | ');
    const { text: out } = scrub(text);
    for (const [name, secret] of Object.entries(FIXTURE_SECRETS)) {
      expect(out, `${name} survived scrubbing`).not.toContain(secret);
    }
  });

  it('scrubs demo log lines but keeps the diagnosis readable', () => {
    const { text, found } = scrub(demoLogLines().join('\n'));
    expect(text).not.toContain(FIXTURE_SECRETS.awsKey);
    expect(text).not.toContain(FIXTURE_SECRETS.mongoUri);
    expect(text).not.toContain(FIXTURE_SECRETS.jwt);
    expect(text).not.toContain(FIXTURE_SECRETS.email);
    // The actual error must survive, or triage is pointless.
    expect(text).toContain("Cannot read properties of undefined (reading 'tier')");
    expect(text).toContain('14 of 20 health checks returned 500');
    expect(Object.keys(found).length).toBeGreaterThan(0);
  });

  it('names what it replaced without leaking the value', () => {
    const { text, found } = scrub(`key=${FIXTURE_SECRETS.awsKey}`);
    expect(found.AWS_ACCESS_KEY).toBe(1);
    expect(text).toContain('[REDACTED:AWS_ACCESS_KEY]');
    expect(JSON.stringify(found)).not.toContain(FIXTURE_SECRETS.awsKey);
  });

  it('redacts the value of a secret-sounding assignment but keeps the key', () => {
    const { text } = scrub('api_key: "abcd1234abcd1234abcd"');
    expect(text).toContain('api_key=[REDACTED:SECRET]');
    expect(text).not.toContain('abcd1234abcd1234abcd');
  });

  it('catches an unknown high-entropy credential', () => {
    const invented = 'Zx8Qp2Lm9Rt4Vb7Nk1Hs6Wy3Cf5Dg0Ja';
    expect(looksLikeSecret(invented)).toBe(true);
    expect(scrub(`token ${invented}`).text).not.toContain(invented);
  });

  it('leaves ordinary prose, paths and versions alone', () => {
    const prose = 'The deploy at src/billing/resolvePlan.ts raised a TypeError after release v2.14.3.';
    expect(scrub(prose).text).toBe(prose);
    expect(looksLikeSecret('src/components/SomeVeryLongFileName')).toBe(false);
    expect(looksLikeSecret('src/billing/resolvePlan.ts')).toBe(false);
    expect(scrub('at src/billing/resolvePlan.ts:42').text).toContain('src/billing/resolvePlan.ts');
    expect(looksLikeSecret('aaaaaaaaaaaaaaaaaaaaaaaaaaaa')).toBe(false);
  });

  it('keeps loopback and broadcast addresses', () => {
    const t = 'bound 127.0.0.1 and 0.0.0.0, upstream 203.0.113.42';
    const out = scrub(t).text;
    expect(out).toContain('127.0.0.1');
    expect(out).toContain('0.0.0.0');
    expect(out).not.toContain('203.0.113.42');
  });

  it('measures entropy sensibly', () => {
    expect(shannonEntropy('aaaaaaaa')).toBe(0);
    expect(shannonEntropy('Zx8Qp2Lm9Rt4Vb7N')).toBeGreaterThan(3.5);
  });

  it('walks nested structures and keeps their shape', () => {
    const { value, found } = scrubDeep({
      ok: true,
      count: 3,
      logs: [`uri=${FIXTURE_SECRETS.mongoUri}`, 'all good'],
      nested: { token: FIXTURE_SECRETS.githubToken },
    });
    const v = value as { ok: boolean; count: number; logs: string[]; nested: { token: string } };
    expect(v.ok).toBe(true);
    expect(v.count).toBe(3);
    expect(v.logs[1]).toBe('all good');
    expect(JSON.stringify(value)).not.toContain(FIXTURE_SECRETS.mongoUri);
    expect(JSON.stringify(value)).not.toContain(FIXTURE_SECRETS.githubToken);
    expect(Object.keys(found).length).toBeGreaterThan(0);
  });

  it('removes a private key block', () => {
    const pem = '-----BEGIN RSA PRIVATE KEY-----\nMIIEowIBAAKCAQEA\n-----END RSA PRIVATE KEY-----';
    expect(scrub(pem).text).toBe('[REDACTED:PRIVATE_KEY]');
  });
});
