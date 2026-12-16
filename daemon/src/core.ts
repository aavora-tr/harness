import { randomBytes } from 'node:crypto';
import { Store } from './store/db.js';
import { Bus } from './bus.js';
import { createLogger, type Logger } from './log.js';
import { createSecretStore, type SecretStore } from './secrets.js';
import { PolicyEngine, loadPolicy, savePolicy } from './policy/engine.js';
import { dbPath, policyPath, ensureHome } from './paths.js';
import type { Policy } from '@harness/protocol';

export const DAEMON_VERSION = '0.1.0';

export interface DaemonOptions {
  dbFile?: string;
  policyFile?: string;
  logger?: Logger;
}

/**
 * Everything the daemon owns. Handlers and managers take this; nothing else
 * reaches for globals, which is what makes the whole thing testable in-process.
 */
export class Daemon {
  readonly store: Store;
  readonly bus = new Bus();
  readonly log: Logger;
  readonly secrets: SecretStore;
  readonly policyEngine: PolicyEngine;
  readonly startedAt = Date.now();
  readonly token = randomBytes(32).toString('hex');
  readonly policyFile: string;

  constructor(opts: DaemonOptions = {}) {
    ensureHome();
    this.log = opts.logger ?? createLogger();
    this.store = new Store(opts.dbFile ?? dbPath());
    this.secrets = createSecretStore();
    this.policyFile = opts.policyFile ?? policyPath();
    this.policyEngine = new PolicyEngine(loadPolicy(this.policyFile));
    if (!this.policyEngine.valid) {
      this.log.error({ err: this.policyEngine.error }, 'policy file is invalid; on-call is disabled');
    }
  }

  get oncallEnabled(): boolean {
    // An invalid policy disables on-call, whatever the setting says (ADR-006).
    return this.store.getBool('oncall_enabled', false) && this.policyEngine.valid;
  }

  setOncallEnabled(v: boolean): void {
    this.store.setBool('oncall_enabled', v);
  }

  get demoMode(): boolean {
    return this.store.getBool('demo_mode', false);
  }

  /**
   * Whether a session runs the scripted provider rather than the real model.
   *
   * A demo session's evidence exists only in the fixtures, so there is nothing
   * behind the connector for a real model to read: it would spend budget and
   * could only report, honestly, that it could not check anything. The same
   * goes for a machine with no model auth configured yet.
   */
  usesMockProvider(demo: boolean): boolean {
    if (process.env.HARNESS_FORCE_PROVIDER === 'mock') return true;
    if (process.env.HARNESS_FORCE_PROVIDER === 'sdk') return false;
    if (this.store.get('model_auth') === null) return true;
    return demo || this.demoMode;
  }

  setPolicy(policy: Policy): void {
    savePolicy(this.policyFile, policy);
    this.policyEngine.replace({ policy, valid: true, error: null });
  }

  reloadPolicy(): void {
    this.policyEngine.replace(loadPolicy(this.policyFile));
  }

  /** Push the Needs-action count so clients can paint a badge. */
  emitBadge(): void {
    this.bus.emit('badge.changed', { needsAction: this.store.needsActionCount() });
  }

  close(): void {
    this.store.close();
  }
}
