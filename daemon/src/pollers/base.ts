import type { EventSource, Severity } from '@harness/protocol';

export interface PolledEvent {
  type: string;
  severity: Severity;
  occurredAt: number;
  url: string | null;
  payload: Record<string, unknown>;
  /** Stable id used to avoid re-emitting the same thing. */
  dedupeKey: string;
  /**
   * Whether this came from a demo poller, i.e. the evidence behind it is
   * fabricated. Stamped by the runner from the poller that produced it.
   */
  demo?: boolean;
}

export interface PollResult {
  events: PolledEvent[];
  cursor: string;
}

export class RateLimited extends Error {
  constructor(readonly retryAfterMs: number) {
    super(`rate limited, retry in ${Math.round(retryAfterMs / 1000)}s`);
  }
}

export interface Poller {
  readonly source: EventSource;
  readonly demo: boolean;
  poll(cursor: string | null): Promise<PollResult>;
}

/**
 * Exponential backoff with a ceiling, reset on the first good poll. A 429
 * that names Retry-After wins over the computed delay.
 */
export class Backoff {
  private failures = 0;
  constructor(private readonly baseMs = 60_000, private readonly maxMs = 15 * 60_000) {}

  get attempts(): number { return this.failures; }

  success(): void { this.failures = 0; }

  fail(retryAfterMs?: number): number {
    this.failures += 1;
    if (retryAfterMs !== undefined) return Math.min(retryAfterMs, this.maxMs);
    const delay = this.baseMs * 2 ** (this.failures - 1);
    // Jitter, so several pollers do not retry in lockstep.
    const jitter = delay * 0.2 * Math.random();
    return Math.min(delay + jitter, this.maxMs);
  }

  nextDelay(intervalMs: number): number {
    return this.failures === 0 ? intervalMs : this.fail();
  }
}

export function parseRetryAfter(header: string | null): number | undefined {
  if (!header) return undefined;
  const seconds = Number(header);
  if (Number.isFinite(seconds)) return seconds * 1000;
  const date = Date.parse(header);
  return Number.isFinite(date) ? Math.max(0, date - Date.now()) : undefined;
}
