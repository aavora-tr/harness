import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { IS_MAC } from './paths.js';

const exec = promisify(execFile);

/**
 * Secrets never touch disk outside the macOS Keychain (safety invariant 4).
 * On non-macOS hosts the daemon keeps them in memory for the life of the
 * process only, so a dev or demo run cannot leave credentials behind.
 */
export interface SecretStore {
  readonly kind: 'keychain' | 'memory';
  get(ref: string): Promise<string | null>;
  set(ref: string, value: string): Promise<void>;
  remove(ref: string): Promise<void>;
}

const SERVICE = 'Harness';

export class MacKeychain implements SecretStore {
  readonly kind = 'keychain' as const;

  async get(ref: string): Promise<string | null> {
    try {
      const { stdout } = await exec('/usr/bin/security', [
        'find-generic-password', '-s', SERVICE, '-a', ref, '-w',
      ]);
      return stdout.replace(/\n$/, '');
    } catch {
      return null;
    }
  }

  async set(ref: string, value: string): Promise<void> {
    await exec('/usr/bin/security', [
      'add-generic-password', '-U', '-s', SERVICE, '-a', ref, '-w', value,
    ]);
  }

  async remove(ref: string): Promise<void> {
    try {
      await exec('/usr/bin/security', ['delete-generic-password', '-s', SERVICE, '-a', ref]);
    } catch { /* already gone */ }
  }
}

export class MemorySecretStore implements SecretStore {
  readonly kind = 'memory' as const;
  private readonly map = new Map<string, string>();
  async get(ref: string): Promise<string | null> { return this.map.get(ref) ?? null; }
  async set(ref: string, value: string): Promise<void> { this.map.set(ref, value); }
  async remove(ref: string): Promise<void> { this.map.delete(ref); }
}

export function createSecretStore(): SecretStore {
  if (IS_MAC && process.env.HARNESS_FORCE_MEMORY_SECRETS !== '1') return new MacKeychain();
  return new MemorySecretStore();
}
