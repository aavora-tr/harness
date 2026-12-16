import { describe, it, expect, beforeEach } from 'vitest';
import { mkdtempSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PolicyEngine, loadPolicy, savePolicy, toolHash, defaultPolicy } from './engine.js';
import { globToRegExp, matchesAny, splitSegments, normalizeCommand } from './match.js';

const tmp = () => mkdtempSync(join(tmpdir(), 'harness-policy-'));

describe('glob matching', () => {
  it('anchors patterns', () => {
    expect(globToRegExp('git status*').test('git status')).toBe(true);
    expect(globToRegExp('git status*').test('git status --short')).toBe(true);
    expect(globToRegExp('git status*').test('xgit status')).toBe(false);
  });

  it('collapses whitespace so padded commands cannot evade a rule', () => {
    expect(normalizeCommand('gh  pr   merge  x')).toBe('gh pr merge x');
    expect(matchesAny('gh  pr   merge 7', ['gh pr merge *'])).toBe('gh pr merge *');
  });

  it('splits chained commands', () => {
    expect(splitSegments('git status && gh pr merge 7')).toEqual(['git status', 'gh pr merge 7']);
    expect(splitSegments('cat a | grep b; rm c')).toEqual(['cat a', 'grep b', 'rm c']);
  });
});

describe('PolicyEngine', () => {
  let engine: PolicyEngine;
  beforeEach(() => {
    engine = new PolicyEngine({ policy: defaultPolicy(), valid: true, error: null });
  });

  it('allows a read-only bash command', () => {
    const d = engine.decide('Bash', { command: 'git status --short' }, 'interactive');
    expect(d.disposition).toBe('allow');
  });

  it('asks when no allow rule matches', () => {
    const d = engine.decide('Bash', { command: 'curl https://example.com' }, 'interactive');
    expect(d.disposition).toBe('ask');
    expect(d.rule).toContain('no bash allow rule matched');
  });

  it('denies a merge even when chained after an allowed command', () => {
    const d = engine.decide('Bash', { command: 'git status && gh pr merge 7' }, 'interactive');
    expect(d.disposition).toBe('deny');
    expect(d.rule).toContain('gh pr merge');
  });

  it('denies deploy-shaped and destructive AWS calls', () => {
    for (const cmd of [
      'aws ecs update-service --service api',
      'aws lambda update-function-code --function-name f',
      'aws s3 delete-object --bucket b --key k',
      'terraform apply -auto-approve',
      'kubectl rollout restart deploy/api',
    ]) {
      expect(engine.decide('Bash', { command: cmd }, 'interactive').disposition).toBe('deny');
    }
  });

  /* Safety invariant 3. */
  it('turns every ask into deny in on-call mode', () => {
    const interactive = engine.decide('Bash', { command: 'curl https://example.com' }, 'interactive');
    const oncall = engine.decide('Bash', { command: 'curl https://example.com' }, 'oncall');
    expect(interactive.disposition).toBe('ask');
    expect(oncall.disposition).toBe('deny');
    expect(oncall.rule).toContain('on-call turns ask into deny');
  });

  /* Safety invariant 1. */
  it('never reaches a merge or deploy tool in either mode', () => {
    const tools = [
      'mcp__github__merge_pull_request',
      'mcp__github__create_deployment',
      'mcp__atlas__delete_cluster',
      'mcp__aws__terminate_instances',
    ];
    for (const mode of ['interactive', 'oncall'] as const) {
      for (const t of tools) {
        expect(engine.decide(t, {}, mode).disposition).toBe('deny');
      }
    }
  });

  it('denies an unreviewed MCP tool', () => {
    const d = engine.decide('mcp__sentry__get_issue', {}, 'interactive');
    expect(d.disposition).toBe('deny');
    expect(d.rule).toContain('not in the reviewed tool list');
  });

  it('honours a reviewed MCP tool per mode', () => {
    const policy = defaultPolicy();
    policy.tools['mcp__sentry__get_issue'] = { risk: 'read', interactive: 'allow', oncall: 'allow' };
    policy.tools['mcp__github__create_pull_request'] = { risk: 'write', interactive: 'ask', oncall: 'deny' };
    engine.replace({ policy, valid: true, error: null });
    expect(engine.decide('mcp__sentry__get_issue', {}, 'oncall').disposition).toBe('allow');
    expect(engine.decide('mcp__github__create_pull_request', {}, 'interactive').disposition).toBe('ask');
    expect(engine.decide('mcp__github__create_pull_request', {}, 'oncall').disposition).toBe('deny');
  });

  it('produces SDK allow and deny lists', () => {
    const policy = defaultPolicy();
    policy.tools['mcp__sentry__get_issue'] = { risk: 'read', interactive: 'allow', oncall: 'allow' };
    policy.tools['mcp__sentry__update_issue'] = { risk: 'write', interactive: 'ask', oncall: 'deny' };
    engine.replace({ policy, valid: true, error: null });
    const rules = engine.sdkRules('oncall');
    expect(rules.allowedTools).toContain('mcp__sentry__get_issue');
    expect(rules.disallowedTools).toContain('mcp__sentry__update_issue');
  });
});

describe('tool classification', () => {
  it('trusts annotations first', () => {
    expect(PolicyEngine.classify('x', 'y', { readOnlyHint: true })).toBe('read');
    expect(PolicyEngine.classify('x', 'y', { destructiveHint: true })).toBe('destructive');
  });
  it('classifies by name when annotations are absent', () => {
    expect(PolicyEngine.classify('mcp__sentry__get_issue', 'Fetch an issue')).toBe('read');
    expect(PolicyEngine.classify('mcp__sentry__list_orgs', 'List orgs')).toBe('read');
    expect(PolicyEngine.classify('mcp__gh__create_pull_request', 'Create a PR')).toBe('write');
    expect(PolicyEngine.classify('mcp__atlas__delete_cluster', 'Delete a cluster')).toBe('destructive');
  });
  it('defaults an unknown tool to write', () => {
    expect(PolicyEngine.classify('mcp__x__frobnicate', 'Does something')).toBe('write');
  });
});

describe('policy file', () => {
  it('writes defaults when the file is missing', () => {
    const dir = tmp();
    const p = join(dir, 'policy.json');
    const loaded = loadPolicy(p);
    expect(loaded.valid).toBe(true);
    expect(JSON.parse(readFileSync(p, 'utf8')).version).toBe(1);
  });

  it('reports invalid JSON without throwing', () => {
    const dir = tmp();
    const p = join(dir, 'policy.json');
    writeFileSync(p, '{not json');
    const loaded = loadPolicy(p);
    expect(loaded.valid).toBe(false);
    expect(loaded.error).toContain('not valid JSON');
  });

  it('reports a schema violation with its path', () => {
    const dir = tmp();
    const p = join(dir, 'policy.json');
    writeFileSync(p, JSON.stringify({ version: 1, oncall: { maxTurns: -4 } }));
    const loaded = loadPolicy(p);
    expect(loaded.valid).toBe(false);
    expect(loaded.error).toContain('oncall.maxTurns');
  });

  it('round-trips through save and load', () => {
    const dir = tmp();
    const p = join(dir, 'policy.json');
    const policy = defaultPolicy();
    policy.oncall.shadow = false;
    savePolicy(p, policy);
    expect(loadPolicy(p).policy.oncall.shadow).toBe(false);
  });
});

describe('tool pinning', () => {
  it('changes when the description or schema changes', () => {
    const a = toolHash('t', 'desc', { type: 'object' });
    expect(toolHash('t', 'desc', { type: 'object' })).toBe(a);
    expect(toolHash('t', 'desc changed', { type: 'object' })).not.toBe(a);
    expect(toolHash('t', 'desc', { type: 'string' })).not.toBe(a);
  });
});
