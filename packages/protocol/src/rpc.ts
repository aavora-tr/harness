import { z } from 'zod';
import {
  AgentInfo, Approval, ApprovalDecision, CommandInfo, DoctorCheck, HarnessEvent,
  Integration, IntegrationId, InvalidAgent, McpToolInfo, ModelAuthMode,
  OnboardingState, Policy, ProjectInfo, Session, SessionKind, Severity,
  EventSource, TriageGrade, ConnectMethod,
} from './types.js';

/** Every RPC method: params schema + result schema. */
export const methods = {
  /* --- health ------------------------------------------------------ */
  'daemon.status': {
    params: z.object({}).default({}),
    result: z.object({
      version: z.string(),
      protocolVersion: z.number().int(),
      startedAt: z.number().int(),
      sessionCount: z.number().int(),
      needsActionCount: z.number().int(),
      oncallEnabled: z.boolean(),
      policyValid: z.boolean(),
      policyError: z.string().nullable(),
      demoMode: z.boolean(),
    }),
  },

  /* --- sessions ---------------------------------------------------- */
  'session.create': {
    params: z.object({
      project: z.string(),
      agent: z.string().nullable().optional(),
      branch: z.string().nullable().optional(),
      prompt: z.string().nullable().optional(),
      kind: SessionKind.default('interactive'),
      title: z.string().nullable().optional(),
    }),
    result: z.object({ session: Session }),
  },
  'session.send': {
    params: z.object({ id: z.string(), text: z.string() }),
    result: z.object({ ok: z.boolean() }),
  },
  'session.interrupt': {
    params: z.object({ id: z.string() }),
    result: z.object({ ok: z.boolean() }),
  },
  'session.close': {
    params: z.object({ id: z.string(), removeWorktree: z.boolean().default(false) }),
    result: z.object({ session: Session }),
  },
  'session.reopen': {
    params: z.object({ id: z.string() }),
    result: z.object({ session: Session }),
  },
  'session.list': {
    params: z.object({ includeArchived: z.boolean().default(false) }).default({ includeArchived: false }),
    result: z.object({ sessions: z.array(Session) }),
  },
  'session.get': {
    params: z.object({ id: z.string() }),
    result: z.object({ session: Session }),
  },
  'session.history': {
    params: z.object({
      id: z.string(),
      before: z.number().int().nullable().optional(),
      limit: z.number().int().positive().max(500).default(200),
    }),
    result: z.object({
      events: z.array(HarnessEvent),
      approvals: z.array(Approval),
    }),
  },
  'session.diff': {
    params: z.object({ id: z.string() }),
    result: z.object({
      files: z.array(z.object({
        path: z.string(), added: z.number().int(), removed: z.number().int(),
      })),
      patch: z.string(),
    }),
  },

  /* --- approvals ---------------------------------------------------- */
  'approval.decide': {
    params: z.object({
      approvalId: z.number().int(),
      decision: ApprovalDecision,
      remember: z.boolean().default(false),
    }),
    result: z.object({ ok: z.boolean() }),
  },
  'approval.pending': {
    params: z.object({}).default({}),
    result: z.object({ approvals: z.array(Approval) }),
  },

  /* --- catalog ------------------------------------------------------ */
  'catalog.agents': {
    params: z.object({ project: z.string().nullable().optional() }).default({}),
    result: z.object({
      agents: z.array(AgentInfo),
      invalid: z.array(InvalidAgent),
    }),
  },
  'catalog.commands': {
    params: z.object({
      project: z.string().nullable().optional(),
      sessionId: z.string().nullable().optional(),
    }).default({}),
    result: z.object({ commands: z.array(CommandInfo) }),
  },
  'catalog.files': {
    params: z.object({ sessionId: z.string(), query: z.string().default('') }),
    result: z.object({ files: z.array(z.string()) }),
  },

  /* --- projects ------------------------------------------------------ */
  'project.add': {
    params: z.object({ path: z.string() }),
    result: z.object({ project: ProjectInfo }),
  },
  'project.remove': {
    params: z.object({ path: z.string() }),
    result: z.object({ ok: z.boolean() }),
  },
  'project.list': {
    params: z.object({}).default({}),
    result: z.object({ projects: z.array(ProjectInfo) }),
  },

  /* --- integrations --------------------------------------------------- */
  'integration.list': {
    params: z.object({}).default({}),
    result: z.object({ integrations: z.array(Integration) }),
  },
  'integration.connect': {
    params: z.object({
      id: IntegrationId,
      method: ConnectMethod,
      fields: z.record(z.string()).default({}),
    }),
    result: z.object({ integration: Integration }),
  },
  'integration.test': {
    params: z.object({ id: IntegrationId }),
    result: z.object({ integration: Integration, detail: z.string() }),
  },
  'integration.disconnect': {
    params: z.object({ id: IntegrationId }),
    result: z.object({ integration: Integration }),
  },
  'integration.skip': {
    params: z.object({ id: IntegrationId }),
    result: z.object({ integration: Integration }),
  },
  'integration.tools': {
    params: z.object({ id: IntegrationId }),
    result: z.object({ tools: z.array(McpToolInfo) }),
  },
  'integration.approveTools': {
    params: z.object({
      id: IntegrationId,
      tools: z.array(z.object({
        name: z.string(),
        interactive: z.enum(['allow', 'ask', 'deny']),
        oncall: z.enum(['allow', 'ask', 'deny']),
      })),
    }),
    result: z.object({ tools: z.array(McpToolInfo) }),
  },

  /* --- policy --------------------------------------------------------- */
  'policy.get': {
    params: z.object({}).default({}),
    result: z.object({ policy: Policy, valid: z.boolean(), error: z.string().nullable() }),
  },
  'policy.set': {
    params: z.object({ policy: Policy }),
    result: z.object({ policy: Policy }),
  },

  /* --- on-call ---------------------------------------------------------- */
  'oncall.setEnabled': {
    params: z.object({ enabled: z.boolean() }),
    result: z.object({ enabled: z.boolean() }),
  },
  'oncall.grade': {
    params: z.object({ sessionId: z.string(), grade: TriageGrade }),
    result: z.object({ ok: z.boolean() }),
  },
  'oncall.metrics': {
    params: z.object({}).default({}),
    result: z.object({
      total: z.number().int(), right: z.number().int(),
      wrong: z.number().int(), ungraded: z.number().int(),
    }),
  },
  /** Test affordance: inject a demo incident immediately. */
  'oncall.simulateIncident': {
    params: z.object({ kind: z.enum(['code', 'infra', 'unsure']).default('code') }),
    result: z.object({ incidentId: z.string() }),
  },

  /* --- timeline --------------------------------------------------------- */
  'timeline.list': {
    params: z.object({
      sources: z.array(EventSource).nullable().optional(),
      severities: z.array(Severity).nullable().optional(),
      before: z.number().int().nullable().optional(),
      limit: z.number().int().positive().max(500).default(100),
    }).default({}),
    result: z.object({ events: z.array(HarnessEvent) }),
  },

  /* --- doctor / onboarding ------------------------------------------------ */
  'doctor.run': {
    params: z.object({}).default({}),
    result: z.object({ checks: z.array(DoctorCheck), ok: z.boolean() }),
  },
  'onboarding.state': {
    params: z.object({}).default({}),
    result: z.object({ state: OnboardingState }),
  },
  'onboarding.setStep': {
    params: z.object({ step: z.string() }),
    result: z.object({ state: OnboardingState }),
  },
  'onboarding.complete': {
    params: z.object({}).default({}),
    result: z.object({ state: OnboardingState }),
  },
  'onboarding.reset': {
    params: z.object({}).default({}),
    result: z.object({ state: OnboardingState }),
  },
  'model.setAuth': {
    params: z.object({
      mode: ModelAuthMode,
      apiKey: z.string().nullable().optional(),
    }),
    result: z.object({ mode: ModelAuthMode, ok: z.boolean(), detail: z.string() }),
  },

  /* --- terminal ------------------------------------------------------------ */
  'terminal.open': {
    params: z.object({ sessionId: z.string() }),
    result: z.object({ command: z.string(), held: z.boolean() }),
  },
  'terminal.release': {
    params: z.object({ sessionId: z.string() }),
    result: z.object({ ok: z.boolean() }),
  },
} as const;

export type MethodName = keyof typeof methods;

/* ------------------------------------------------------------------ */
/* Notifications                                                       */
/* ------------------------------------------------------------------ */

export const notifications = {
  'session.updated': z.object({ session: Session }),
  'event.appended': z.object({ event: HarnessEvent }),
  'approval.requested': z.object({ approval: Approval }),
  'approval.resolved': z.object({ approval: Approval }),
  'integration.status': z.object({ integration: Integration }),
  'doctor.result': z.object({ checks: z.array(DoctorCheck), ok: z.boolean() }),
  'catalog.changed': z.object({ what: z.enum(['agents', 'commands']) }),
  'badge.changed': z.object({ needsAction: z.number().int() }),
  'notify': z.object({
    title: z.string(),
    body: z.string(),
    sessionId: z.string().nullable(),
    kind: z.enum(['needs-approval', 'needs-answer', 'errored', 'oncall']),
  }),
} as const;

export type NotificationName = keyof typeof notifications;

export type ParamsOf<M extends MethodName> = z.input<(typeof methods)[M]['params']>;
export type ResultOf<M extends MethodName> = z.infer<(typeof methods)[M]['result']>;
export type NotificationPayload<N extends NotificationName> = z.infer<(typeof notifications)[N]>;

/* ------------------------------------------------------------------ */
/* JSON-RPC envelopes                                                  */
/* ------------------------------------------------------------------ */

export const RpcRequest = z.object({
  jsonrpc: z.literal('2.0'),
  id: z.union([z.string(), z.number()]),
  method: z.string(),
  params: z.unknown().optional(),
});
export type RpcRequest = z.infer<typeof RpcRequest>;

export const RpcNotification = z.object({
  jsonrpc: z.literal('2.0'),
  method: z.string(),
  params: z.unknown().optional(),
});
export type RpcNotification = z.infer<typeof RpcNotification>;

export const RpcError = z.object({
  code: z.number().int(),
  message: z.string(),
  data: z.unknown().optional(),
});
export type RpcError = z.infer<typeof RpcError>;

export const ErrorCodes = {
  parseError: -32700,
  invalidRequest: -32600,
  methodNotFound: -32601,
  invalidParams: -32602,
  internalError: -32603,
  unauthorized: -32000,
  notFound: -32001,
  conflict: -32002,
  policyDenied: -32003,
} as const;
