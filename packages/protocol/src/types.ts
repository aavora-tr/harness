import { z } from 'zod';

/** The product name lives in exactly one place so it can change. */
export const PRODUCT_NAME = 'Harness';
/** Label for the built-in agent. Never "Claude Code" (ADR-001). */
export const DEFAULT_AGENT_LABEL = 'Claude Agent';
export const PROTOCOL_VERSION = 1;

/* ------------------------------------------------------------------ */
/* Sessions                                                            */
/* ------------------------------------------------------------------ */

export const SessionKind = z.enum(['interactive', 'oncall-triage', 'oncall-fix']);
export type SessionKind = z.infer<typeof SessionKind>;

export const SessionState = z.enum([
  'starting',
  'running',
  'needs-approval',
  'needs-answer',
  'errored',
  'ready-for-review',
  'archived',
]);
export type SessionState = z.infer<typeof SessionState>;

/** Sidebar grouping, derived from state. Order matters for display. */
export const SessionGroup = z.enum(['needs-action', 'in-progress', 'archived']);
export type SessionGroup = z.infer<typeof SessionGroup>;

export const STATE_GROUP: Record<SessionState, SessionGroup> = {
  starting: 'in-progress',
  running: 'in-progress',
  'needs-approval': 'needs-action',
  'needs-answer': 'needs-action',
  errored: 'needs-action',
  'ready-for-review': 'needs-action',
  archived: 'archived',
};

/** Lower sorts first inside the Needs action group. */
export const STATE_PRIORITY: Record<SessionState, number> = {
  'needs-approval': 0,
  'needs-answer': 1,
  errored: 2,
  'ready-for-review': 3,
  running: 4,
  starting: 5,
  archived: 6,
};

export function groupForState(s: SessionState): SessionGroup {
  return STATE_GROUP[s];
}
export function needsAction(s: SessionState): boolean {
  return STATE_GROUP[s] === 'needs-action';
}

export const Session = z.object({
  id: z.string(),
  sdkSession: z.string().nullable(),
  kind: SessionKind,
  projectPath: z.string(),
  worktreePath: z.string().nullable(),
  branch: z.string().nullable(),
  agent: z.string().nullable(),
  state: SessionState,
  title: z.string().nullable(),
  incidentId: z.string().nullable(),
  createdAt: z.number().int(),
  closedAt: z.number().int().nullable(),
  /** Convenience for clients; derived from state. */
  group: SessionGroup,
  /** True while a terminal holds the session lock (M9). */
  terminalHeld: z.boolean().default(false),
  /** Demo sessions are labelled in the UI. */
  demo: z.boolean().default(false),
});
export type Session = z.infer<typeof Session>;

/* ------------------------------------------------------------------ */
/* Events                                                              */
/* ------------------------------------------------------------------ */

export const EventSource = z.enum([
  'sdk',
  'harness',
  'betterstack',
  'sentry',
  'meticulous',
]);
export type EventSource = z.infer<typeof EventSource>;

export const Severity = z.enum(['info', 'warning', 'critical']);
export type Severity = z.infer<typeof Severity>;

export const HarnessEvent = z.object({
  id: z.number().int(),
  sessionId: z.string().nullable(),
  source: EventSource,
  /** e.g. 'assistant', 'tool_use', 'tool_result', 'result', 'incident.created' */
  type: z.string(),
  severity: Severity.nullable(),
  occurredAt: z.number().int(),
  url: z.string().nullable(),
  payload: z.unknown(),
  demo: z.boolean().default(false),
});
export type HarnessEvent = z.infer<typeof HarnessEvent>;

/* ------------------------------------------------------------------ */
/* Approvals                                                           */
/* ------------------------------------------------------------------ */

export const ApprovalDecision = z.enum(['allow', 'allow-session', 'deny']);
export type ApprovalDecision = z.infer<typeof ApprovalDecision>;

export const Approval = z.object({
  id: z.number().int(),
  sessionId: z.string(),
  tool: z.string(),
  input: z.unknown(),
  /** Human-readable policy rule that produced the ask, e.g. 'bash:ask (no rule matched)'. */
  rule: z.string().nullable(),
  decision: z.enum(['allow', 'deny']).nullable(),
  decidedBy: z.enum(['policy', 'user', 'timeout']).nullable(),
  createdAt: z.number().int(),
  decidedAt: z.number().int().nullable(),
});
export type Approval = z.infer<typeof Approval>;

/* ------------------------------------------------------------------ */
/* Policy                                                              */
/* ------------------------------------------------------------------ */

export const RiskTier = z.enum(['read', 'write', 'destructive']);
export type RiskTier = z.infer<typeof RiskTier>;

export const Disposition = z.enum(['allow', 'ask', 'deny']);
export type Disposition = z.infer<typeof Disposition>;

export const ToolPolicy = z.object({
  risk: RiskTier,
  interactive: Disposition,
  oncall: Disposition,
  /** sha256 of name+description+inputSchema at approval time. */
  pin: z.string().optional(),
  constraints: z.record(z.unknown()).optional(),
});
export type ToolPolicy = z.infer<typeof ToolPolicy>;

export const OncallPolicy = z.object({
  maxUsdPerIncident: z.number().positive().default(5),
  maxTurns: z.number().int().positive().default(60),
  maxMinutes: z.number().int().positive().default(20),
  shadow: z.boolean().default(true),
  /** Log groups on-call may read. Empty = none. */
  logGroups: z.array(z.string()).default([]),
});
export type OncallPolicy = z.infer<typeof OncallPolicy>;

export const Policy = z.object({
  version: z.literal(1),
  tools: z.record(ToolPolicy).default({}),
  bash: z
    .object({
      allow: z.array(z.string()).default([]),
      deny: z.array(z.string()).default([]),
    })
    .default({ allow: [], deny: [] }),
  oncall: OncallPolicy.default({
    maxUsdPerIncident: 5,
    maxTurns: 60,
    maxMinutes: 20,
    shadow: true,
    logGroups: [],
  }),
});
export type Policy = z.infer<typeof Policy>;

/* ------------------------------------------------------------------ */
/* Integrations                                                        */
/* ------------------------------------------------------------------ */

export const IntegrationId = z.enum([
  'betterstack',
  'sentry',
  'meticulous',
  'github',
  'aws',
  'atlas',
]);
export type IntegrationId = z.infer<typeof IntegrationId>;

export const IntegrationStatus = z.enum([
  'disconnected',
  'connected',
  'error',
  'demo',
  'skipped',
]);
export type IntegrationStatus = z.infer<typeof IntegrationStatus>;

export const ConnectMethod = z.enum(['oauth', 'token', 'cli', 'profile', 'demo']);
export type ConnectMethod = z.infer<typeof ConnectMethod>;

export const Integration = z.object({
  id: IntegrationId,
  label: z.string(),
  status: IntegrationStatus,
  account: z.string().nullable(),
  org: z.string().nullable(),
  role: z.string().nullable(),
  readonly: z.boolean(),
  testedAt: z.number().int().nullable(),
  /** Why a capability is unavailable, shown greyed out in the UI. */
  limitations: z.array(z.string()).default([]),
  methods: z.array(ConnectMethod),
  error: z.string().nullable().default(null),
});
export type Integration = z.infer<typeof Integration>;

export const McpToolInfo = z.object({
  name: z.string(),
  description: z.string(),
  risk: RiskTier,
  /** sha256 over name+description+schema. */
  hash: z.string(),
  /** Set when the stored pin differs from hash: needs re-review. */
  changed: z.boolean().default(false),
  interactive: Disposition,
  oncall: Disposition,
});
export type McpToolInfo = z.infer<typeof McpToolInfo>;

/* ------------------------------------------------------------------ */
/* Catalog: agents, skills, commands                                   */
/* ------------------------------------------------------------------ */

export const AgentInfo = z.object({
  name: z.string(),
  description: z.string(),
  model: z.string().nullable(),
  color: z.string().nullable(),
  source: z.enum(['user', 'project', 'builtin']),
  path: z.string().nullable(),
  /** The agent carries a prompt that replaces the default system prompt. */
  customPrompt: z.boolean(),
});
export type AgentInfo = z.infer<typeof AgentInfo>;

export const InvalidAgent = z.object({
  path: z.string(),
  reason: z.string(),
});
export type InvalidAgent = z.infer<typeof InvalidAgent>;

export const CommandInfo = z.object({
  name: z.string(),
  description: z.string(),
  argumentHint: z.string().nullable(),
  source: z.enum(['user-skill', 'project-skill', 'user-command', 'project-command', 'sdk']),
});
export type CommandInfo = z.infer<typeof CommandInfo>;

export const ProjectInfo = z.object({
  path: z.string(),
  name: z.string(),
  defaultBranch: z.string().nullable(),
  addedAt: z.number().int(),
});
export type ProjectInfo = z.infer<typeof ProjectInfo>;

/* ------------------------------------------------------------------ */
/* Doctor / onboarding                                                 */
/* ------------------------------------------------------------------ */

export const CheckStatus = z.enum(['pass', 'warn', 'fail']);
export type CheckStatus = z.infer<typeof CheckStatus>;

export const DoctorCheck = z.object({
  id: z.string(),
  label: z.string(),
  status: CheckStatus,
  detail: z.string(),
  /** Shown as "Fix: ..." when not passing. */
  fix: z.string().nullable(),
  /** A failing blocking check prevents Continue. */
  blocking: z.boolean(),
});
export type DoctorCheck = z.infer<typeof DoctorCheck>;

export const ModelAuthMode = z.enum(['local-claude', 'api-key', 'unset']);
export type ModelAuthMode = z.infer<typeof ModelAuthMode>;

export const OnboardingStep = z.enum([
  'welcome',
  'doctor',
  'model',
  'projects',
  'connectors',
  'tools',
  'oncall',
  'done',
]);
export type OnboardingStep = z.infer<typeof OnboardingStep>;

export const OnboardingState = z.object({
  complete: z.boolean(),
  step: OnboardingStep,
  modelAuth: ModelAuthMode,
  projectCount: z.number().int(),
  connectedCount: z.number().int(),
});
export type OnboardingState = z.infer<typeof OnboardingState>;

/* ------------------------------------------------------------------ */
/* Triage (on-call)                                                    */
/* ------------------------------------------------------------------ */

export const TriageEvidence = z.object({
  source: z.string(),
  url: z.string().nullable(),
  excerpt: z.string(),
});
export type TriageEvidence = z.infer<typeof TriageEvidence>;

export const TriageResult = z.object({
  classification: z.enum(['code', 'infra', 'unsure']),
  confidence: z.number().min(0).max(1),
  summary: z.string(),
  timeline: z.array(z.string()),
  evidence: z.array(TriageEvidence),
  suspectedCommit: z.string().nullable().optional(),
  nextSteps: z.array(z.string()),
});
export type TriageResult = z.infer<typeof TriageResult>;

export const TriageGrade = z.enum(['right', 'wrong', 'ungraded']);
export type TriageGrade = z.infer<typeof TriageGrade>;
