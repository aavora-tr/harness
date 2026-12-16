import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import type {
  Approval, HarnessEvent, Integration, IntegrationId, IntegrationStatus,
  ProjectInfo, Session, SessionKind, SessionState, Severity, EventSource,
  RiskTier, TriageGrade,
} from '@harness/protocol';
import { groupForState } from '@harness/protocol';
import { MIGRATIONS } from './schema.js';

/**
 * Node 22 ships SQLite as the builtin `node:sqlite`. It is loaded through
 * createRequire rather than a static import because bundlers whose builtin
 * list predates Node 22 try to resolve it from disk and fail.
 */
const nodeRequire = createRequire(import.meta.url);
const { DatabaseSync } = nodeRequire('node:sqlite') as typeof import('node:sqlite');
type DatabaseSync = import('node:sqlite').DatabaseSync;

type Row = Record<string, unknown>;

const num = (v: unknown): number => Number(v);
const str = (v: unknown): string => String(v);
const nstr = (v: unknown): string | null => (v === null || v === undefined ? null : String(v));
const nnum = (v: unknown): number | null => (v === null || v === undefined ? null : Number(v));
const bool = (v: unknown): boolean => Number(v) !== 0;
const b2i = (v: boolean): number => (v ? 1 : 0);

export class Store {
  readonly db: DatabaseSync;
  private closed = false;

  /** True once close() has run. Late writes from a stopping runner are dropped
   *  rather than throwing, so shutdown is never a source of errors. */
  get isClosed(): boolean { return this.closed; }

  constructor(path: string) {
    if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
    this.db = new DatabaseSync(path);
    this.db.exec('pragma journal_mode = WAL');
    this.db.exec('pragma foreign_keys = ON');
    this.migrate();
  }

  private migrate(): void {
    this.db.exec('create table if not exists _migrations (id integer primary key, name text not null, applied_at integer not null)');
    const applied = new Set(
      (this.db.prepare('select id from _migrations').all() as Row[]).map((r) => num(r.id)),
    );
    for (const m of MIGRATIONS) {
      if (applied.has(m.id)) continue;
      this.db.exec('begin');
      try {
        this.db.exec(m.sql);
        this.db.prepare('insert into _migrations (id, name, applied_at) values (?, ?, ?)')
          .run(m.id, m.name, Date.now());
        this.db.exec('commit');
      } catch (e) {
        this.db.exec('rollback');
        throw e;
      }
    }
  }

  close(): void {
    if (this.closed) return;
    this.closed = true;
    this.db.close();
  }

  /* ---------------- sessions ---------------- */

  private toSession(r: Row): Session {
    const state = str(r.state) as SessionState;
    return {
      id: str(r.id),
      sdkSession: nstr(r.sdk_session),
      kind: str(r.kind) as SessionKind,
      projectPath: str(r.project_path),
      worktreePath: nstr(r.worktree_path),
      branch: nstr(r.branch),
      agent: nstr(r.agent),
      state,
      title: nstr(r.title),
      incidentId: nstr(r.incident_id),
      createdAt: num(r.created_at),
      closedAt: nnum(r.closed_at),
      group: groupForState(state),
      terminalHeld: bool(r.terminal_held),
      demo: bool(r.demo),
    };
  }

  insertSession(s: {
    id: string; kind: SessionKind; projectPath: string; worktreePath: string | null;
    branch: string | null; agent: string | null; state: SessionState;
    title: string | null; incidentId: string | null; demo: boolean;
  }): Session {
    this.db.prepare(`insert into sessions
      (id, kind, project_path, worktree_path, branch, agent, state, title, incident_id, created_at, demo)
      values (?,?,?,?,?,?,?,?,?,?,?)`)
      .run(s.id, s.kind, s.projectPath, s.worktreePath, s.branch, s.agent, s.state,
        s.title, s.incidentId, Date.now(), b2i(s.demo));
    return this.getSession(s.id)!;
  }

  getSession(id: string): Session | null {
    if (this.closed) return null;
    const r = this.db.prepare('select * from sessions where id = ?').get(id) as Row | undefined;
    return r ? this.toSession(r) : null;
  }

  listSessions(includeArchived: boolean): Session[] {
    const sql = includeArchived
      ? 'select * from sessions order by created_at desc'
      : "select * from sessions where state != 'archived' order by created_at desc";
    return (this.db.prepare(sql).all() as Row[]).map((r) => this.toSession(r));
  }

  updateSession(id: string, patch: Partial<{
    sdkSession: string | null; state: SessionState; title: string | null;
    worktreePath: string | null; closedAt: number | null; terminalHeld: boolean;
    branch: string | null; grade: TriageGrade;
  }>): Session | null {
    const map: Record<string, string> = {
      sdkSession: 'sdk_session', state: 'state', title: 'title',
      worktreePath: 'worktree_path', closedAt: 'closed_at',
      terminalHeld: 'terminal_held', branch: 'branch', grade: 'grade',
    };
    const sets: string[] = [];
    const vals: (string | number | null)[] = [];
    for (const [k, v] of Object.entries(patch)) {
      const col = map[k];
      if (!col) continue;
      sets.push(`${col} = ?`);
      vals.push(typeof v === 'boolean' ? b2i(v) : (v as string | number | null));
    }
    if (this.closed || !sets.length) return this.getSession(id);
    this.db.prepare(`update sessions set ${sets.join(', ')} where id = ?`).run(...vals, id);
    return this.getSession(id);
  }

  setGrade(id: string, grade: TriageGrade): void {
    this.db.prepare('update sessions set grade = ? where id = ?').run(grade, id);
  }

  gradeCounts(): { total: number; right: number; wrong: number; ungraded: number } {
    const rows = this.db.prepare(
      "select grade, count(*) c from sessions where kind = 'oncall-triage' group by grade",
    ).all() as Row[];
    const out = { total: 0, right: 0, wrong: 0, ungraded: 0 };
    for (const r of rows) {
      const c = num(r.c);
      out.total += c;
      const g = str(r.grade);
      if (g === 'right') out.right += c;
      else if (g === 'wrong') out.wrong += c;
      else out.ungraded += c;
    }
    return out;
  }

  needsActionCount(): number {
    if (this.closed) return 0;
    const r = this.db.prepare(
      `select count(*) c from sessions where state in
       ('needs-approval','needs-answer','errored','ready-for-review')`,
    ).get() as Row;
    return num(r.c);
  }

  /* ---------------- events ---------------- */

  private toEvent(r: Row): HarnessEvent {
    let payload: unknown;
    try { payload = JSON.parse(str(r.payload)); } catch { payload = str(r.payload); }
    return {
      id: num(r.id),
      sessionId: nstr(r.session_id),
      source: str(r.source) as EventSource,
      type: str(r.type),
      severity: nstr(r.severity) as Severity | null,
      occurredAt: num(r.occurred_at),
      url: nstr(r.url),
      payload,
      demo: bool(r.demo),
    };
  }

  appendEvent(e: {
    sessionId: string | null; source: EventSource; type: string;
    severity?: Severity | null; occurredAt?: number; url?: string | null;
    payload: unknown; demo?: boolean;
  }): HarnessEvent {
    if (this.closed) return null as unknown as HarnessEvent;
    const info = this.db.prepare(
      `insert into events (session_id, source, type, severity, occurred_at, url, payload, demo)
       values (?,?,?,?,?,?,?,?)`,
    ).run(
      e.sessionId, e.source, e.type, e.severity ?? null,
      e.occurredAt ?? Date.now(), e.url ?? null,
      JSON.stringify(e.payload ?? null), b2i(e.demo ?? false),
    );
    return this.getEvent(Number(info.lastInsertRowid))!;
  }

  getEvent(id: number): HarnessEvent | null {
    const r = this.db.prepare('select * from events where id = ?').get(id) as Row | undefined;
    return r ? this.toEvent(r) : null;
  }

  sessionEvents(sessionId: string, before: number | null, limit: number): HarnessEvent[] {
    const sql = before
      ? 'select * from events where session_id = ? and id < ? order by id desc limit ?'
      : 'select * from events where session_id = ? order by id desc limit ?';
    const rows = (before
      ? this.db.prepare(sql).all(sessionId, before, limit)
      : this.db.prepare(sql).all(sessionId, limit)) as Row[];
    return rows.map((r) => this.toEvent(r)).reverse();
  }

  timeline(opts: {
    sources?: EventSource[] | null; severities?: Severity[] | null;
    before?: number | null; limit: number;
  }): HarnessEvent[] {
    const where: string[] = [];
    const vals: (string | number)[] = [];
    if (opts.sources?.length) {
      where.push(`source in (${opts.sources.map(() => '?').join(',')})`);
      vals.push(...opts.sources);
    }
    if (opts.severities?.length) {
      where.push(`severity in (${opts.severities.map(() => '?').join(',')})`);
      vals.push(...opts.severities);
    }
    if (opts.before) { where.push('id < ?'); vals.push(opts.before); }
    const sql = `select * from events ${where.length ? 'where ' + where.join(' and ') : ''} order by id desc limit ?`;
    return (this.db.prepare(sql).all(...vals, opts.limit) as Row[]).map((r) => this.toEvent(r));
  }

  /* ---------------- approvals ---------------- */

  private toApproval(r: Row): Approval {
    let input: unknown;
    try { input = JSON.parse(str(r.input)); } catch { input = str(r.input); }
    return {
      id: num(r.id),
      sessionId: str(r.session_id),
      tool: str(r.tool),
      input,
      rule: nstr(r.rule),
      decision: nstr(r.decision) as 'allow' | 'deny' | null,
      decidedBy: nstr(r.decided_by) as 'policy' | 'user' | 'timeout' | null,
      createdAt: num(r.created_at),
      decidedAt: nnum(r.decided_at),
    };
  }

  insertApproval(a: {
    sessionId: string; tool: string; input: unknown; rule: string | null;
    decision?: 'allow' | 'deny' | null; decidedBy?: 'policy' | 'user' | 'timeout' | null;
  }): Approval {
    const now = Date.now();
    const decided = a.decision ?? null;
    const info = this.db.prepare(
      `insert into approvals (session_id, tool, input, rule, decision, decided_by, created_at, decided_at)
       values (?,?,?,?,?,?,?,?)`,
    ).run(a.sessionId, a.tool, JSON.stringify(a.input ?? null), a.rule,
      decided, a.decidedBy ?? null, now, decided ? now : null);
    return this.getApproval(Number(info.lastInsertRowid))!;
  }

  getApproval(id: number): Approval | null {
    const r = this.db.prepare('select * from approvals where id = ?').get(id) as Row | undefined;
    return r ? this.toApproval(r) : null;
  }

  decideApproval(id: number, decision: 'allow' | 'deny', by: 'user' | 'policy' | 'timeout'): Approval | null {
    this.db.prepare('update approvals set decision = ?, decided_by = ?, decided_at = ? where id = ? and decision is null')
      .run(decision, by, Date.now(), id);
    return this.getApproval(id);
  }

  pendingApprovals(sessionId?: string): Approval[] {
    const rows = (sessionId
      ? this.db.prepare('select * from approvals where decision is null and session_id = ? order by id').all(sessionId)
      : this.db.prepare('select * from approvals where decision is null order by id').all()) as Row[];
    return rows.map((r) => this.toApproval(r));
  }

  sessionApprovals(sessionId: string): Approval[] {
    return (this.db.prepare('select * from approvals where session_id = ? order by id').all(sessionId) as Row[])
      .map((r) => this.toApproval(r));
  }

  /* ---------------- projects ---------------- */

  addProject(p: ProjectInfo): ProjectInfo {
    this.db.prepare(
      'insert or replace into projects (path, name, default_branch, added_at) values (?,?,?,?)',
    ).run(p.path, p.name, p.defaultBranch, p.addedAt);
    return p;
  }

  removeProject(path: string): void {
    this.db.prepare('delete from projects where path = ?').run(path);
  }

  listProjects(): ProjectInfo[] {
    return (this.db.prepare('select * from projects order by added_at').all() as Row[]).map((r) => ({
      path: str(r.path), name: str(r.name),
      defaultBranch: nstr(r.default_branch), addedAt: num(r.added_at),
    }));
  }

  /* ---------------- integrations ---------------- */

  upsertIntegration(i: {
    id: IntegrationId; status: IntegrationStatus; account?: string | null;
    org?: string | null; role?: string | null; keychainRef?: string | null;
    readonly?: boolean; testedAt?: number | null; limitations?: string[];
    error?: string | null;
  }): void {
    this.db.prepare(
      `insert into integrations (id, status, account, org, role, keychain_ref, readonly, tested_at, limitations, error)
       values (?,?,?,?,?,?,?,?,?,?)
       on conflict(id) do update set status=excluded.status, account=excluded.account,
         org=excluded.org, role=excluded.role, keychain_ref=excluded.keychain_ref,
         readonly=excluded.readonly, tested_at=excluded.tested_at,
         limitations=excluded.limitations, error=excluded.error`,
    ).run(i.id, i.status, i.account ?? null, i.org ?? null, i.role ?? null,
      i.keychainRef ?? null, b2i(i.readonly ?? true), i.testedAt ?? null,
      JSON.stringify(i.limitations ?? []), i.error ?? null);
  }

  getIntegrationRow(id: IntegrationId): Partial<Integration> | null {
    const r = this.db.prepare('select * from integrations where id = ?').get(id) as Row | undefined;
    if (!r) return null;
    let limitations: string[] = [];
    try { limitations = JSON.parse(str(r.limitations)) as string[]; } catch { /* ignore */ }
    return {
      id: str(r.id) as IntegrationId,
      status: str(r.status) as IntegrationStatus,
      account: nstr(r.account), org: nstr(r.org), role: nstr(r.role),
      readonly: bool(r.readonly), testedAt: nnum(r.tested_at),
      limitations, error: nstr(r.error),
    };
  }

  /* ---------------- tool pins ---------------- */

  pinTool(integrationId: string, toolName: string, hash: string, description: string, risk: RiskTier): void {
    this.db.prepare(
      `insert into tool_pins (integration_id, tool_name, hash, description, risk, approved_at)
       values (?,?,?,?,?,?)
       on conflict(integration_id, tool_name) do update set hash=excluded.hash,
         description=excluded.description, risk=excluded.risk, approved_at=excluded.approved_at`,
    ).run(integrationId, toolName, hash, description, risk, Date.now());
  }

  getPin(integrationId: string, toolName: string): string | null {
    const r = this.db.prepare('select hash from tool_pins where integration_id = ? and tool_name = ?')
      .get(integrationId, toolName) as Row | undefined;
    return r ? str(r.hash) : null;
  }

  /* ---------------- cursors ---------------- */

  getCursor(source: string): string | null {
    const r = this.db.prepare('select cursor from poller_cursors where source = ?').get(source) as Row | undefined;
    return r ? str(r.cursor) : null;
  }

  setCursor(source: string, cursor: string): void {
    this.db.prepare(
      `insert into poller_cursors (source, cursor, updated_at) values (?,?,?)
       on conflict(source) do update set cursor=excluded.cursor, updated_at=excluded.updated_at`,
    ).run(source, cursor, Date.now());
  }

  /* ---------------- incident dedupe ---------------- */

  /** Returns true if this is a new incident worth triaging. */
  claimIncident(incidentId: string, monitorKey: string, windowMs: number): boolean {
    const existing = this.db.prepare('select incident_id from incidents_seen where incident_id = ?')
      .get(incidentId) as Row | undefined;
    if (existing) return false;
    const recent = this.db.prepare(
      'select incident_id from incidents_seen where monitor_key = ? and first_seen > ? limit 1',
    ).get(monitorKey, Date.now() - windowMs) as Row | undefined;
    this.db.prepare('insert into incidents_seen (incident_id, monitor_key, first_seen) values (?,?,?)')
      .run(incidentId, monitorKey, Date.now());
    return !recent;
  }

  linkIncidentSession(incidentId: string, sessionId: string): void {
    this.db.prepare('update incidents_seen set session_id = ? where incident_id = ?').run(sessionId, incidentId);
  }

  /* ---------------- settings ---------------- */

  get(key: string): string | null {
    const r = this.db.prepare('select value from settings where key = ?').get(key) as Row | undefined;
    return r ? str(r.value) : null;
  }

  set(key: string, value: string): void {
    this.db.prepare('insert into settings (key, value) values (?,?) on conflict(key) do update set value=excluded.value')
      .run(key, value);
  }

  getBool(key: string, dflt = false): boolean {
    const v = this.get(key);
    return v === null ? dflt : v === 'true';
  }

  setBool(key: string, value: boolean): void { this.set(key, value ? 'true' : 'false'); }
}
