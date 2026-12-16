import { homedir, platform } from 'node:os';
import { join } from 'node:path';
import { mkdirSync } from 'node:fs';

export const IS_MAC = platform() === 'darwin';

/**
 * All daemon state lives under one root. HARNESS_HOME overrides it, which is
 * how the test suite and the demo instance stay out of the user's real data.
 */
export function harnessHome(): string {
  const override = process.env.HARNESS_HOME;
  if (override) return override;
  return IS_MAC
    ? join(homedir(), 'Library', 'Application Support', 'Harness')
    : join(process.env.XDG_DATA_HOME ?? join(homedir(), '.local', 'share'), 'harness');
}

export function ensureHome(): string {
  const h = harnessHome();
  mkdirSync(h, { recursive: true });
  return h;
}

export const dbPath = () => join(harnessHome(), 'harness.db');
export const policyPath = () => join(harnessHome(), 'policy.json');
export const daemonInfoPath = () => join(harnessHome(), 'daemon.json');
export const logPath = () => join(harnessHome(), 'daemon.log');
export const secretsDevPath = () => join(harnessHome(), 'secrets.dev.json');
