/** Ordered migrations. Never edit one that has shipped; append instead. */
export const MIGRATIONS: { id: number; name: string; sql: string }[] = [
  {
    id: 1,
    name: 'initial',
    sql: `
create table sessions (
  id text primary key,
  sdk_session text,
  kind text not null,
  project_path text not null,
  worktree_path text,
  branch text,
  agent text,
  state text not null,
  title text,
  incident_id text,
  created_at integer not null,
  closed_at integer,
  terminal_held integer not null default 0,
  demo integer not null default 0,
  grade text not null default 'ungraded'
);
create index sessions_state on sessions(state);

create table events (
  id integer primary key,
  session_id text references sessions(id),
  source text not null,
  type text not null,
  severity text,
  occurred_at integer not null,
  url text,
  payload text not null,
  demo integer not null default 0
);
create index events_session on events(session_id, id);
create index events_time on events(occurred_at desc);

create table approvals (
  id integer primary key,
  session_id text not null references sessions(id),
  tool text not null,
  input text not null,
  rule text,
  decision text,
  decided_by text,
  created_at integer not null,
  decided_at integer
);
create index approvals_session on approvals(session_id);
create index approvals_pending on approvals(decision) where decision is null;

create table integrations (
  id text primary key,
  status text not null,
  account text,
  org text,
  role text,
  keychain_ref text,
  readonly integer not null default 1,
  tested_at integer,
  limitations text not null default '[]',
  error text
);

create table poller_cursors (
  source text primary key,
  cursor text not null,
  updated_at integer not null
);

create table projects (
  path text primary key,
  name text not null,
  default_branch text,
  added_at integer not null
);

create table settings (
  key text primary key,
  value text not null
);

create table tool_pins (
  integration_id text not null,
  tool_name text not null,
  hash text not null,
  description text not null default '',
  risk text not null default 'write',
  approved_at integer not null,
  primary key (integration_id, tool_name)
);

create table incidents_seen (
  incident_id text primary key,
  monitor_key text not null,
  first_seen integer not null,
  session_id text
);
create index incidents_monitor on incidents_seen(monitor_key, first_seen desc);
`,
  },
];
