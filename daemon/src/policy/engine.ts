import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { Policy, type Disposition, type RiskTier } from '@harness/protocol';
import { defaultPolicy, DENY_ALWAYS } from './defaults.js';
import { matchesAny, splitSegments } from './match.js';

export type Mode = 'interactive' | 'oncall';

export interface Decision {
  disposition: Disposition;
  /** Human-readable rule, shown on the approval card and stored in the audit row. */
  rule: string;
}

export interface LoadedPolicy {
  policy: Policy;
  valid: boolean;
  error: string | null;
}

export function loadPolicy(path: string): LoadedPolicy {
  if (!existsSync(path)) {
    const p = defaultPolicy();
    writeFileSync(path, JSON.stringify(p, null, 2));
    return { policy: p, valid: true, error: null };
  }
  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(path, 'utf8'));
  } catch (e) {
    return { policy: defaultPolicy(), valid: false, error: `policy.json is not valid JSON: ${(e as Error).message}` };
  }
  const parsed = Policy.safeParse(raw);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const where = issue?.path.join('.') || '(root)';
    return {
      policy: defaultPolicy(),
      valid: false,
      error: `policy.json is invalid at ${where}: ${issue?.message ?? 'unknown error'}`,
    };
  }
  return { policy: parsed.data, valid: true, error: null };
}

export function savePolicy(path: string, policy: Policy): void {
  writeFileSync(path, JSON.stringify(policy, null, 2));
}

/** sha256 over name + description + input schema, used to pin MCP tools. */
export function toolHash(name: string, description: string, schema: unknown): string {
  const h = createHash('sha256');
  h.update(name);
  h.update('\u0000');
  h.update(description);
  h.update('\u0000');
  h.update(JSON.stringify(schema ?? null));
  return `sha256:${h.digest('hex')}`;
}

/** Tools that change the world and are never reachable, in any mode. */
const NEVER: RegExp[] = [
  /merge_pull_request/i,
  /^mcp__github__merge/i,
  /deploy/i,
  /restart_(service|instance|cluster)/i,
  /terminate/i,
  /delete_(cluster|database|deployment|project)/i,
];

export class PolicyEngine {
  constructor(private loaded: LoadedPolicy) {}

  get policy(): Policy { return this.loaded.policy; }
  get valid(): boolean { return this.loaded.valid; }
  get error(): string | null { return this.loaded.error; }

  replace(loaded: LoadedPolicy): void { this.loaded = loaded; }

  /**
   * The one place a tool call is judged. Order: hard denies, then Bash
   * patterns, then the per-tool table, then the default for the tier.
   * In on-call mode "ask" always becomes "deny" (safety invariant 3).
   */
  decide(tool: string, input: Record<string, unknown>, mode: Mode): Decision {
    const d = this.decideRaw(tool, input, mode);
    if (mode === 'oncall' && d.disposition === 'ask') {
      return { disposition: 'deny', rule: `${d.rule} → deny (on-call turns ask into deny)` };
    }
    return d;
  }

  private decideRaw(tool: string, input: Record<string, unknown>, mode: Mode): Decision {
    for (const re of NEVER) {
      if (re.test(tool)) {
        return { disposition: 'deny', rule: `tool "${tool}" is never allowed (safety invariant 1)` };
      }
    }

    if (tool === 'Bash') {
      return this.decideBash(String(input.command ?? ''), mode);
    }

    const entry = this.policy.tools[tool];
    if (entry) {
      const disp = mode === 'oncall' ? entry.oncall : entry.interactive;
      return { disposition: disp, rule: `policy.tools["${tool}"].${mode} = ${disp}` };
    }

    // Unknown MCP tool: denied until reviewed (ADR-005 pinning).
    if (tool.startsWith('mcp__')) {
      return { disposition: 'deny', rule: `"${tool}" is not in the reviewed tool list, so it is denied until approved` };
    }

    return this.defaultForBuiltin(tool, mode);
  }

  private decideBash(command: string, mode: Mode): Decision {
    const segments = splitSegments(command);
    const toCheck = segments.length ? segments : [command];

    for (const seg of toCheck) {
      const denied = matchesAny(seg, this.policy.bash.deny);
      if (denied) {
        return { disposition: 'deny', rule: `bash deny rule "${denied}" matched "${seg}"` };
      }
    }
    // Every segment must be explicitly allowed, or the whole call is an ask.
    const unmatched = toCheck.find((seg) => !matchesAny(seg, this.policy.bash.allow));
    if (unmatched) {
      return {
        disposition: 'ask',
        rule: `no bash allow rule matched "${unmatched}"`,
      };
    }
    const first = matchesAny(toCheck[0] ?? '', this.policy.bash.allow);
    return { disposition: 'allow', rule: `bash allow rule "${first}" matched` };
  }

  private defaultForBuiltin(tool: string, mode: Mode): Decision {
    const reads = ['Read', 'Glob', 'Grep', 'NotebookRead', 'TodoWrite', 'Task', 'WebFetch', 'WebSearch'];
    const writes = ['Write', 'Edit', 'MultiEdit', 'NotebookEdit'];
    if (reads.includes(tool)) {
      return { disposition: 'allow', rule: `built-in read tool "${tool}" defaults to allow` };
    }
    if (writes.includes(tool)) {
      return mode === 'oncall'
        ? { disposition: 'allow', rule: `built-in write tool "${tool}" writes only inside the session worktree` }
        : { disposition: 'allow', rule: `built-in write tool "${tool}" writes only inside the session worktree` };
    }
    return { disposition: 'ask', rule: `unknown tool "${tool}" defaults to ask` };
  }

  /** Tier a tool by its annotations when present, else by name and description. */
  static classify(
    name: string,
    description: string,
    annotations?: { readOnlyHint?: boolean; destructiveHint?: boolean },
  ): RiskTier {
    if (annotations?.destructiveHint === true) return 'destructive';
    if (annotations?.readOnlyHint === true) return 'read';
    const hay = `${name} ${description}`.toLowerCase();
    if (/\b(delete|destroy|terminate|drop|purge|remove|revoke|merge|deploy|restart)\b/.test(hay)) {
      return 'destructive';
    }
    if (/^(get|list|search|read|find|fetch|describe|query|whoami|show|view|count|explain)/.test(name.replace(/^mcp__[^_]+__/, ''))) {
      return 'read';
    }
    if (/\b(create|update|set|write|post|put|patch|add|edit|modify|assign|resolve)\b/.test(hay)) {
      return 'write';
    }
    return 'write'; // unknown defaults to write
  }

  /** Allow and deny lists handed to the SDK at session start, as a second layer. */
  sdkRules(mode: Mode): { allowedTools: string[]; disallowedTools: string[] } {
    const allowedTools: string[] = [];
    const disallowedTools: string[] = [];
    for (const [tool, entry] of Object.entries(this.policy.tools)) {
      const disp = mode === 'oncall' ? entry.oncall : entry.interactive;
      if (disp === 'allow') allowedTools.push(tool);
      if (disp === 'deny') disallowedTools.push(tool);
    }
    return { allowedTools, disallowedTools };
  }
}

export { defaultPolicy, DENY_ALWAYS };
