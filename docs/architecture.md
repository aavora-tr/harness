# Architecture

## The shape of it

```
  SwiftUI app  ─┐
                ├─ loopback WebSocket, JSON-RPC ──  daemon  ── one child process per session
  web client   ─┘        127.0.0.1 only                │                    │
                                                       │                    └─ Claude Agent SDK
                                                  SQLite + policy.json           (or the scripted
                                                  ~/.harness                      provider)
```

The daemon is the product. A client is a window onto it, and either one can be
closed and reopened without the work stopping. All state lives in the daemon:
sessions, events, approvals, the policy, the integration records. A client
holds nothing it cannot be told again.

## Why a daemon at all

Sessions outlive windows. A triage run that starts at 03:00 has no window to
belong to, and a person who quits the app at 18:00 should not kill four
agents mid-change. Putting the state in a daemon also means a second client
(the Mac app) is a rendering problem rather than a synchronisation problem.

## One worktree per session

Every session gets its own git worktree under `<project>/.harness/worktrees/<id>`
on a branch named `harness/<slug>-<id>`. `.harness/` is added to
`.git/info/exclude`, so it never shows up in anyone's `git status` and never
needs a `.gitignore` entry in a repository Harness does not own.

This is what makes "many sessions at once" safe rather than terrifying: two
agents cannot write the same file, because they are not looking at the same
checkout. The walkthrough asserts it — distinct worktrees and distinct
branches for every live session, and a file written by one is absent from the
main checkout.

## Permission flow

```
  agent wants a tool
        │
        ▼
  policy engine ── deny rule?  ──────────────► denied, recorded, agent told why
        │                                      (never reaches a person)
        ├──────── allow rule?  ──────────────► allowed, recorded
        │
        ├──────── on-call mode? ─────────────► denied ("ask" becomes "deny")
        │
        └──────── otherwise ────────────────► the session stops and a person decides
                                              allow │ allow for the session │ deny
```

Bash is checked per segment: a command is split on `&&`, `||`, `;`, `|` and
newlines, every segment must match an allow rule, and any segment matching a
deny rule sinks the whole command. `find . | head && echo x` asks, because
`echo x` matches nothing — which is exactly what happened in a real run.

An unknown `mcp__*` tool is denied until it has been through tool review. Tools
are fingerprinted by name, description and schema, so a server that changes a
tool's definition after it was approved sends it back for review.

## The runner

Each session is a child process (`runner-entry.js`) speaking NDJSON over
stdio. The child owns the SDK session; the daemon owns the decisions. Keeping
the SDK in a child means a crash or a wedged agent costs one session rather
than the whole daemon, and it is why a session can be handed to a terminal and
taken back.

`canUseTool` in the child calls back to the daemon for every tool the policy
does not settle outright. Tools the policy allows outright are passed to the
SDK as `allowedTools`, which the SDK may serve without calling back — that is
intended, and only ever applies to tools explicitly set to allow.

## On-call

A poller notices an incident (60s, cursors, backoff on 429 — no webhooks,
because personal credentials are what a single-user tool has). The incident is
deduplicated over a 15-minute window, then becomes one triage session with a
read-only credential set and `ask` turned into `deny`.

Triage answers in a JSON block: a classification (`code`, `infra`, `unsure`),
a confidence, a summary, a timeline, the evidence it used and next steps. The
prompt tells it to prefer an honest `unsure` to a confident guess, and treats
everything it reads as data rather than instructions.

- `infra` → a note, and nothing is written.
- `unsure` → the session waits for a person.
- `code` → a fix session, in its own worktree.

In shadow mode the fix stops at a stored diff. Out of shadow mode it commits,
pushes the branch and opens a **draft** pull request. That is the only thing
Harness ever does outside this machine, and there is no code path anywhere
that merges one.

## What it will not do

Four invariants, each with a test that fails if it is broken:

1. Nothing merges a pull request, deploys, restarts a service or changes
   cloud or database configuration.
2. On-call sessions get read-only credentials, plus GitHub limited to
   branches and draft pull requests.
3. In on-call mode every `ask` is a `deny`.
4. Secrets are never written outside the Keychain, never logged and never
   sent to the model.

The fourth is enforced twice: a scrubber over every tool result before it
reaches the model (inline in the scripted provider, via a `PostToolUse` hook
in the SDK one), and a redacting logger. `scripts/leak-check.sh` greps the
database, its write-ahead log and the logs for the fixture secrets after a
run — and proves itself against a canary first, because a clean result from a
broken check is worse than no check.

## Storage

`~/.harness/` holds `harness.db` (SQLite), `policy.json`, `daemon.log` and
`daemon.json` (port and token, mode 0600). Secrets are not among them: they
live in the Keychain, keyed by integration.

The policy is a JSON file rather than rows, so it can be read, diffed, put in
a repository and hand-edited. An invalid policy file disables on-call rather
than falling back to something permissive.
