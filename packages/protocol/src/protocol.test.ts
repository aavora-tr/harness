import { describe, it, expect } from 'vitest';
import { methods, notifications, ErrorCodes } from './rpc.js';
import {
  Session, Policy, STATE_GROUP, STATE_PRIORITY, SessionState,
  groupForState, needsAction, PRODUCT_NAME, DEFAULT_AGENT_LABEL,
} from './types.js';

describe('protocol', () => {
  it('declares every method required by the spec', () => {
    const required = [
      'session.create', 'session.send', 'session.interrupt', 'session.close',
      'session.reopen', 'session.list', 'session.history', 'approval.decide',
      'catalog.agents', 'catalog.commands', 'catalog.files', 'project.add',
      'project.list', 'integration.list', 'integration.connect', 'integration.test',
      'integration.disconnect', 'integration.tools', 'policy.get', 'policy.set',
      'oncall.setEnabled', 'doctor.run', 'onboarding.state', 'onboarding.complete',
      'terminal.open',
    ];
    for (const m of required) expect(Object.keys(methods)).toContain(m);
  });

  it('declares every notification required by the spec', () => {
    for (const n of ['session.updated', 'event.appended', 'approval.requested',
      'integration.status', 'doctor.result']) {
      expect(Object.keys(notifications)).toContain(n);
    }
  });

  it('every state maps to exactly one group with a priority', () => {
    for (const s of SessionState.options) {
      expect(STATE_GROUP[s]).toBeDefined();
      expect(STATE_PRIORITY[s]).toBeTypeOf('number');
    }
  });

  it('needs-action covers approval, answer, errored and ready-for-review', () => {
    expect(needsAction('needs-approval')).toBe(true);
    expect(needsAction('needs-answer')).toBe(true);
    expect(needsAction('errored')).toBe(true);
    expect(needsAction('ready-for-review')).toBe(true);
    expect(needsAction('running')).toBe(false);
    expect(needsAction('starting')).toBe(false);
    expect(needsAction('archived')).toBe(false);
    expect(groupForState('running')).toBe('in-progress');
    expect(groupForState('archived')).toBe('archived');
  });

  it('orders needs-action by approval, answer, errored, then ready-for-review', () => {
    const order = (['ready-for-review', 'errored', 'needs-answer', 'needs-approval'] as const)
      .slice()
      .sort((a, b) => STATE_PRIORITY[a] - STATE_PRIORITY[b]);
    expect(order).toEqual(['needs-approval', 'needs-answer', 'errored', 'ready-for-review']);
  });

  it('parses a valid policy and applies defaults', () => {
    const p = Policy.parse({ version: 1 });
    expect(p.oncall.shadow).toBe(true);
    expect(p.oncall.maxUsdPerIncident).toBe(5);
    expect(p.bash.allow).toEqual([]);
  });

  it('rejects a policy with the wrong version', () => {
    expect(Policy.safeParse({ version: 2 }).success).toBe(false);
  });

  it('rejects an unknown session state', () => {
    const bad = { id: 'a', sdkSession: null, kind: 'interactive', projectPath: '/p',
      worktreePath: null, branch: null, agent: null, state: 'bogus', title: null,
      incidentId: null, createdAt: 1, closedAt: null, group: 'in-progress' };
    expect(Session.safeParse(bad).success).toBe(false);
  });

  it('never brands the product as Claude Code', () => {
    expect(PRODUCT_NAME).toBe('Harness');
    expect(DEFAULT_AGENT_LABEL).toBe('Claude Agent');
    expect(DEFAULT_AGENT_LABEL).not.toContain('Claude Code');
  });

  it('has distinct JSON-RPC error codes', () => {
    const vals = Object.values(ErrorCodes);
    expect(new Set(vals).size).toBe(vals.length);
  });
});
