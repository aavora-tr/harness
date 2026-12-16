import pino from 'pino';
import { logPath, ensureHome } from './paths.js';

/**
 * Patterns that must never reach the log. Redaction is belt-and-braces: the
 * daemon also never passes secrets to the logger deliberately.
 */
const SECRET_KEYS = [
  'token', 'apiKey', 'api_key', 'password', 'secret', 'authorization',
  'accessToken', 'refreshToken', 'connectionString', 'clientSecret',
];

const SECRET_PATTERNS: RegExp[] = [
  /sntryu_[A-Za-z0-9]{8,}/g,
  /sk-ant-[A-Za-z0-9_-]{8,}/g,
  /gh[pousr]_[A-Za-z0-9]{8,}/g,
  /AKIA[0-9A-Z]{12,}/g,
  /mongodb(\+srv)?:\/\/[^\s"']+/g,
  /eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{5,}/g,
];

export function redactString(s: string): string {
  let out = s;
  for (const re of SECRET_PATTERNS) out = out.replace(re, '[REDACTED]');
  return out;
}

export function createLogger(dest?: string) {
  ensureHome();
  const target = dest ?? logPath();
  const streams: pino.StreamEntry[] = [
    { level: 'debug', stream: pino.destination({ dest: target, sync: false, mkdir: true }) },
  ];
  if (process.env.HARNESS_LOG_STDOUT !== '0') {
    streams.push({ level: (process.env.HARNESS_LOG_LEVEL as pino.Level) ?? 'info', stream: process.stdout });
  }
  return pino(
    {
      level: 'debug',
      redact: {
        paths: SECRET_KEYS.flatMap((k) => [k, `*.${k}`, `*.*.${k}`, `fields.${k}`]),
        censor: '[REDACTED]',
      },
      hooks: {
        logMethod(args, method) {
          const scrubbed = args.map((a) => (typeof a === 'string' ? redactString(a) : a));
          return method.apply(this, scrubbed as Parameters<typeof method>);
        },
      },
    },
    pino.multistream(streams),
  );
}

export type Logger = ReturnType<typeof createLogger>;
