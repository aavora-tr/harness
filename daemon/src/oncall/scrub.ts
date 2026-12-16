/**
 * Scrubs secrets and personal data out of tool results before they reach the
 * model (safety invariant 4). Pattern list plus a high-entropy check, because
 * no pattern list is complete.
 *
 * This is best-effort by design: on-call reads are also limited to the
 * services and log groups named in the policy, so scrubbing is the second
 * line of defence, not the only one.
 */

export interface ScrubResult {
  text: string;
  /** What was replaced, by type, for the audit trail. Never the values. */
  found: Record<string, number>;
}

interface Rule { type: string; re: RegExp }

const RULES: Rule[] = [
  { type: 'AWS_ACCESS_KEY', re: /\b(?:AKIA|ASIA|AGPA|AIDA|AROA|ANPA|ANVA)[0-9A-Z]{12,20}\b/g },
  { type: 'AWS_SECRET_KEY', re: /\baws_secret_access_key\s*[=:]\s*["']?([A-Za-z0-9/+=]{40})["']?/gi },
  { type: 'GITHUB_TOKEN', re: /\bgh[pousr]_[A-Za-z0-9]{16,}\b/g },
  { type: 'GITHUB_PAT', re: /\bgithub_pat_[A-Za-z0-9_]{20,}\b/g },
  { type: 'ANTHROPIC_KEY', re: /\bsk-ant-[A-Za-z0-9_-]{16,}\b/g },
  { type: 'OPENAI_KEY', re: /\bsk-[A-Za-z0-9]{32,}\b/g },
  { type: 'SENTRY_TOKEN', re: /\bsntry[a-z]_[A-Za-z0-9]{16,}\b/g },
  { type: 'SLACK_TOKEN', re: /\bxox[abprs]-[A-Za-z0-9-]{10,}\b/g },
  { type: 'JWT', re: /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{4,}\b/g },
  { type: 'CONNECTION_STRING', re: /\b(?:mongodb(?:\+srv)?|postgres(?:ql)?|mysql|redis|amqp):\/\/[^\s"'<>]+/gi },
  { type: 'BEARER', re: /\b[Bb]earer\s+[A-Za-z0-9._~+/-]{16,}=*/g },
  { type: 'BASIC_AUTH', re: /\b[Bb]asic\s+[A-Za-z0-9+/]{16,}=*/g },
  { type: 'PRIVATE_KEY', re: /-----BEGIN (?:RSA |EC |OPENSSH |PGP )?PRIVATE KEY-----[\s\S]*?-----END[^-]*-----/g },
  { type: 'EMAIL', re: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g },
  { type: 'IPV4', re: /\b(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)\b/g },
  { type: 'CREDIT_CARD', re: /\b(?:\d[ -]*?){13,16}\b/g },
  // key=value and "key": "value" shapes for anything secret-sounding
  {
    type: 'SECRET_ASSIGNMENT',
    re: /\b(api[_-]?key|secret|password|passwd|pwd|token|credential|auth)\b\s*["']?\s*[=:]\s*["']?([^\s"',;)}]{8,})/gi,
  },
];

/** IPs that identify nothing and would only add noise if redacted. */
const IP_ALLOW = /^(?:0\.0\.0\.0|127\.\d+\.\d+\.\d+|255\.255\.255\.255|\d+\.\d+\.\d+\.0)$/;

export function shannonEntropy(s: string): number {
  if (!s) return 0;
  const counts = new Map<string, number>();
  for (const ch of s) counts.set(ch, (counts.get(ch) ?? 0) + 1);
  let h = 0;
  for (const c of counts.values()) {
    const p = c / s.length;
    h -= p * Math.log2(p);
  }
  return h;
}

/**
 * A long, mixed-alphabet, high-entropy run is probably a credential even if
 * no pattern names it. Hex hashes and base64 blobs both land here.
 */
const WORDLIKE = /^[A-Za-z][A-Za-z0-9]*$/;
const FILE_EXT = /\.(ts|tsx|js|jsx|mjs|cjs|json|md|yml|yaml|txt|log|go|py|rb|rs|java|css|html|sh|sql|lock|toml)$/i;

/**
 * A slash-separated run of ordinary words is a path, not a credential.
 * Credentials of this length almost always carry digits, so a digitless
 * word path is safe to keep; a named extension settles it either way.
 */
function looksLikePath(token: string): boolean {
  if (!token.includes('/')) return false;
  if (FILE_EXT.test(token)) return true;
  if (/[0-9]/.test(token)) return false;
  return token.split('/').filter(Boolean).every((seg) => seg.length <= 24 && WORDLIKE.test(seg));
}

export function looksLikeSecret(token: string): boolean {
  if (token.length < 24) return false;
  if (!/^[A-Za-z0-9_\-+/=]+$/.test(token)) return false;
  if (/^[0-9]+$/.test(token)) return false;
  if (looksLikePath(token)) return false;
  const classes = [/[a-z]/, /[A-Z]/, /[0-9]/].filter((r) => r.test(token)).length;
  if (classes < 2) return false;
  // A dictionary-ish path or sentence has lower entropy than a key.
  return shannonEntropy(token) >= 3.6;
}

export function scrub(input: string): ScrubResult {
  const found: Record<string, number> = {};
  let text = input;

  const bump = (type: string) => { found[type] = (found[type] ?? 0) + 1; };

  for (const rule of RULES) {
    text = text.replace(rule.re, (match, ...groups) => {
      if (rule.type === 'IPV4' && IP_ALLOW.test(match)) return match;
      if (rule.type === 'CREDIT_CARD') {
        const digits = match.replace(/\D/g, '');
        if (digits.length < 13 || !luhn(digits)) return match;
      }
      if (rule.type === 'SECRET_ASSIGNMENT') {
        // Keep the key, replace only the value.
        const key = String(groups[0] ?? 'secret');
        bump(rule.type);
        return `${key}=[REDACTED:SECRET]`;
      }
      if (rule.type === 'AWS_SECRET_KEY') {
        bump(rule.type);
        return 'aws_secret_access_key=[REDACTED:AWS_SECRET_KEY]';
      }
      bump(rule.type);
      return `[REDACTED:${rule.type}]`;
    });
  }

  // Entropy sweep over what survived.
  text = text.replace(/[A-Za-z0-9_\-+/=]{24,}/g, (token) => {
    if (token.startsWith('[REDACTED:')) return token;
    if (!looksLikeSecret(token)) return token;
    bump('HIGH_ENTROPY');
    return '[REDACTED:HIGH_ENTROPY]';
  });

  return { text, found };
}

function luhn(digits: string): boolean {
  let sum = 0;
  let alt = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let n = Number(digits[i]);
    if (alt) { n *= 2; if (n > 9) n -= 9; }
    sum += n;
    alt = !alt;
  }
  return sum % 10 === 0;
}

/** Scrubs any JSON-ish structure, leaving its shape alone. */
export function scrubDeep(value: unknown): { value: unknown; found: Record<string, number> } {
  const found: Record<string, number> = {};
  const merge = (f: Record<string, number>) => {
    for (const [k, v] of Object.entries(f)) found[k] = (found[k] ?? 0) + v;
  };
  const walk = (v: unknown): unknown => {
    if (typeof v === 'string') {
      const r = scrub(v);
      merge(r.found);
      return r.text;
    }
    if (Array.isArray(v)) return v.map(walk);
    if (v && typeof v === 'object') {
      return Object.fromEntries(Object.entries(v as Record<string, unknown>).map(([k, x]) => [k, walk(x)]));
    }
    return v;
  };
  return { value: walk(value), found };
}
