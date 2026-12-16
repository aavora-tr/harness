# Decisions

Every place where this build departs from the brief, or where a choice was
ambiguous and had to be made. Each one says what was decided and why, so it
can be reversed by someone who disagrees.

## Deviations from the brief

### 1. Model auth offers the local Claude login, not only an API key

The brief and ADR-007 say: use an Anthropic API key, do not implement
claude.ai sign-in. Onboarding instead offers a choice:

- **Use my local Claude login** (the default) — no key is injected, and the
  session inherits whatever the `claude` CLI on this machine is signed in to.
- **Anthropic API key** — stored in the Keychain, as the brief describes.

The reasoning: the SDK's rule concerns *distributing* a product that signs
people into claude.ai. Harness runs on the user's own machine against a CLI
they already installed and signed in to. Deleting `ANTHROPIC_API_KEY` from the
child's environment and letting the CLI use its own session is not a sign-in
implementation; it is the absence of one. This was raised with the user before
being built.

Where it lives: `daemon/src/sessions/sdk-provider.ts`, `ModelAuthMode` in
`packages/protocol/src/types.ts`.

### 2. The verified client is the web client, not the Mac app

The brief's Definition of Done leans on `make app` and `xcodebuild test`. The
user then set a different bar: *"build it in a way where you can test it.
Definition of done is that you can use it yourself."* This build ran on Linux
with no Mac and no Swift toolchain, so:

- The **web client** (`web/`, Preact) is a first-class client, served by the
  daemon on loopback. It is what the walkthroughs drive, and it is fully
  verified.
- The **SwiftUI client** (`apps/mac/`) is written against the same JSON-RPC
  protocol, with its model types generated from the protocol's JSON Schema. It
  has **never been compiled or run**. Treat it as a reviewed draft.

This is the single biggest caveat in the delivery. See "Not verified" below.

### 3. `node:sqlite` instead of `better-sqlite3`

Node 22 ships `DatabaseSync`, which needs no native build and no compiler on
the user's machine. It is loaded through `createRequire` in
`daemon/src/store/db.ts` rather than a static import, because Vite's builtin
module list predates `node:sqlite` and a static import breaks the test runner.
The cost: SQLite is still flagged experimental in Node, so the daemon prints a
warning on start.

### 4. The policy's per-tool `constraints` field is still untyped

`ToolPolicy.constraints` is `z.record(z.unknown())` and nothing reads it. It
survives as `JSONAny` in the generated Swift. It should either be designed
properly or removed; leaving an untyped hole in a *policy* type is the kind of
thing that quietly becomes a security gap. Flagged rather than guessed at.

## Choices that were ambiguous

### Allowing a tool "for this session" is scoped to the command

Approving one `rm -rf build` must not silently permit every other shell
command for the rest of the session. For `Bash` the grant is remembered
against the exact normalised command; for every other tool it is remembered
against the tool, which is what "allow Read for this session" is understood to
mean. A grant never overrides a deny rule in either case.

Found by the browser walkthrough; see `grantKey` in
`daemon/src/sessions/manager.ts` and the three tests around it.

### A session is "demo" if its inputs are fabricated

Not if the daemon is in demo mode, and not because of the kind of session. A
triage run off a real Better Stack incident is real work; one off a fixture is
not, and must never reach a real model — there is nothing behind a demo
connector for it to read, so it would spend budget to report that it could not
check anything. The flag follows the incident, decided once in
`Daemon.usesMockProvider`.

### The scripted provider really executes its tools

`mock-provider.ts` does not fake tool results: it writes files, runs commands
through the policy engine and reads from the worktree. A fake would not
exercise worktree isolation, approvals or the state machine, which are the
parts worth testing. `HARNESS_FORCE_PROVIDER=mock` makes the walkthroughs
deterministic and free.

### The daemon takes its token on a header as well as a query parameter

A browser cannot set headers on a WebSocket, so `?token=` stays for the web
client, which strips it from the address bar immediately. A native client
sends `Authorization: Bearer`, where it cannot end up in a logged URL. Both
paths are verified, as is rejection without a token.

### Tests run the runner in-process

`HARNESS_RUNNER=inproc` keeps unit tests fast and debuggable. The child-process
path is the default everywhere else and is what the browser walkthroughs
exercise, so both are covered.

### Secrets off macOS live only in memory

`MacKeychain` shells out to `/usr/bin/security`. On anything else,
`MemorySecretStore` holds secrets in the process and never writes them down.
That keeps the daemon runnable for development on Linux without inventing a
second, weaker secret store that might ship by accident.

## Not verified

These are written and reviewed but were not exercised, because this machine
could not:

1. **The SwiftUI client.** Never compiled. No Swift toolchain, no macOS.
2. **`make app`, `make install-app`, the launch agent.** They need `xcodegen`,
   `xcodebuild` and macOS.
3. **The Keychain path.** `MemorySecretStore` was used throughout.
4. **OAuth against real MCP servers.** Discovery, dynamic client registration
   and PKCE are implemented to the spec in
   `daemon/src/integrations/oauth.ts`, and never run against a live server.
5. **Live calls to Better Stack, Meticulous and Sentry.** All three endpoints
   are now read from the vendors' own material rather than recalled (see
   below), and pinned by contract tests against stubs. What no test here can
   prove is that the services behave the way their own OpenAPI documents and
   client packages say. That needs real tokens.
6. **`gh pr create` against GitHub.** It is tested against a real bare git
   remote and a recording `gh` that captures the exact argv and environment,
   which proves the arguments and that nothing merges, but not GitHub's own
   behaviour. The flags themselves are checked against the installed gh's own
   manual — see below.

## The Meticulous API

This was a guess in the first delivery — an invented `/api/v1/test-runs` with
a `Bearer` header, a flat array, and fields called `url`, `branch` and
`failed`. Nearly every detail was wrong.

It is now read out of the published `@alwaysmeticulous/client` package rather
than from documentation, which is the vendor's own code and so cannot be
stale in the way a doc page can:

| Thing | Value | Where it came from |
| --- | --- | --- |
| Base URL | `https://app.meticulous.ai/api/` | `dist/http-request.js`, `BASE_API_URL` |
| List runs | `GET agent/projects/test-runs` | `dist/api/agent-test-runs.api.js` |
| Auth | `Authorization: <token>` — **no `Bearer`** | `dist/client.js`, `headers.authorization = sentToken` |
| Identity | `GET agent/whoami` | `dist/api/agent.api.js` |
| Response | `{ testRuns: TestRunListItem[], notes?: string[] }` | `dist/api/agent-test-runs.types.d.ts` |
| Run fields | `id`, `createdAt`, `status`, `commitSha`, `prNumber?`, `diffCount?` | same |
| Statuses | `PreProcessing`, `Scheduled`, `Running`, `Partial`, `PostProcessing`, `Success`, `Failure`, `Aborted`, `Skipped`, `ExecutionError`, `Deferred`, `ResultsReused` | `@alwaysmeticulous/api`, `test-run.types.d.ts` |
| In progress | `PreProcessing`, `Scheduled`, `Running`, `PostProcessing` | `dist/api/test-run.constants.js` |
| Paging | `limit` (default 100), `offset`, `createdSince` (a date) | `agent-test-runs.types.d.ts` |
| Run link | `/organizations/<org>/projects/<project>/test-runs/<id>` | CLI reference |

The bare token is the detail worth noticing: every other connector here takes
`Bearer`, so the plausible guess was the wrong one.

`daemon/src/pollers/meticulous.test.ts` pins the path, the parameters, the
header and the response handling against a stub that answers in the
documented shape. Two deliberate mutations — putting `Bearer` back, and
restoring the old path — each fail it.

**Still not verified:** that app.meticulous.ai behaves the way its own client
package says. That needs a real token, which this machine does not have. The
`project` slug comes from `agent/whoami`'s `selectedProject` and is stored on
the integration row; a token with no default project polls nothing and says
so in the connector card.

Worth knowing for later: the package also reveals an MCP endpoint at
`https://app.meticulous.ai/api/mcp`. Harness already speaks MCP, so that is
probably a better integration than polling, and is not built.

## The Better Stack API

This was also wrong in the first delivery: `GET
https://uptime.betterstack.com/api/v2/incidents`, with the monitor read from
an `attributes.monitor_id` that does not exist, `from` sent as an ISO
datetime, every incident filed as `critical`, and the event's link pointing at
the monitored website rather than the incident.

It is now read from the vendor's published OpenAPI document and the reference
page for the endpoint, both fetched in December 2026:

| Thing | Value | Where it came from |
| --- | --- | --- |
| Host | `https://uptime.betterstack.com` (with `https://incidents.betterstack.com` an alias serving the same API) | `incidents.json`, `servers` |
| List incidents | `GET /api/v8/incidents` — **v8, not v2** | `incidents.json`, `paths`; `list-all-incidents.md` |
| Auth | `Authorization: Bearer <token>`, a team-scoped **Incidents** token | `list-all-incidents.md`, `[[header]]`; `docs/api.md` |
| Team | `team_id=t123`, only needed for a global token | `incidents.json`, `team_id` parameter |
| Date filter | `from` / `to` take a whole UTC day (`2024-12-24`, `now`, `now-7d`). An ISO datetime is a **422** | `incidents.json`, `from` description; the 422 example |
| Paging | `per_page` default 10, **maximum 50**; `page` from 1; `pagination.{first,last,prev,next,total_count}` | `incidents.json`, parameter schemas and the 200 schema |
| Sort | `started_at`, `resolved_at`, `created_at`, `-` for descending; default `-started_at` | `incidents.json`, `sort` description |
| Response | JSON:API — `data[].{id,type,attributes,relationships}` | `incidents.json`, 200 schema |
| Monitor | `relationships.monitor.data.id`, nullable. There is **no `monitor_id` attribute** — that name is a query parameter only | `incidents.json`, attribute list vs. `relationships` |
| Status | `Started`, `Acknowledged`, `Resolved`, `Validating`, `Unconfirmed` | `incidents.json`, `status` enum with `x-enum-descriptions` |
| Links | `attributes.url` is the monitored address (nullable); `attributes.web_url` is the incident's own page | `incidents.json`, 200 example |
| Errors | 401 bad token, 403 wrong application or a role below Responder, 422 unreadable filter | `list-all-incidents.md`, `[[response]]` |

Two details are worth noticing. The version is the one nearly every secondary
source gets wrong: `v2` is widely repeated and is not an endpoint this API
has. And `from` looks like it should take an instant but does not, so the
poller narrows the request to a UTC day and then makes the exact cut against
its millisecond cursor itself.

Severity is now derived from `status` rather than hard-coded: `Started` is
critical, `Acknowledged` and `Validating` are warnings, `Resolved` and
`Unconfirmed` are informational, and an unrecognised status falls back to a
warning rather than paging someone.

`daemon/src/pollers/betterstack.test.ts` pins the host, the version, the
parameters, the header, the client-side date cut and the response handling
against a stub that answers in the documented shape. Seven deliberate
mutations each fail it: the old `v2` path, the alias host, reading
`monitor_id` from attributes, an ISO datetime in `from`, a hard-coded
`critical`, the monitored URL in place of the incident page, and a `per_page`
above the maximum.

**Not verified:** rate-limit behaviour. The published document carries no 429
for this endpoint and documents no `Retry-After` anywhere in the Incidents
API, and both rate-limit doc pages 404. `getWithAuth` still treats a 429 as a
`RateLimited` with the header's delay, falling back to 60s — which is the
right shape if a limit exists and harmless if it does not, but it is an
assumption rather than a citation.

Also unfollowed: `pagination.next`. One poll takes at most 50 incidents,
newest first. A longer backlog is picked up by later polls, and `dedupeKey`
keeps an incident that is seen twice from being raised twice.

## The Sentry API

The endpoint and the field reads were right. The things around them were not.

Read from Sentry's published OpenAPI description
(`getsentry/sentry-api-schema`, `openapi-derefed.json`) in December 2026:

| Thing | Value | Where it came from |
| --- | --- | --- |
| Server | `https://{region}.sentry.io/api/0`, regions `us` and `de` | `servers` |
| List issues | `GET /organizations/{org}/issues/` | `paths`, `listOrganizationIssues` |
| Auth | `Authorization: Bearer <token>` | `components.securitySchemes.auth_token`, http/bearer |
| Scopes | `event:read`, `event:write` or `event:admin` | the operation's `security` |
| Query | `query` (default `is:unresolved`), `sort` (`date` = last seen, the default), `limit` (default and **maximum 100**), `statsPeriod` (a number and one of s/m/h/d/w) | parameter schemas |
| Paging | a `cursor` parameter fed by the `Link` header, not a body field | `cursor` parameter |
| Issue fields | `id`, `shortId`, `title`, `culprit`, `permalink`, `level`, `count`, `userCount`, `firstSeen`, `lastSeen`, `project` | the 200 schema |
| `count` | **a string**, not a number | the 200 schema |
| `level` | `sample`, `debug`, `info`, `warning`, `error`, `fatal`, `unknown` | the 200 schema's enum |
| Organizations | `GET /organizations/`, with `access` (the token's scopes) and `links.regionUrl` | the 200 schema |
| Members | `GET /organizations/{org}/members/`, role field is **`orgRole`** | the 200 schema |

Four things were wrong:

1. **The region.** The poller hard-coded `https://sentry.io`, and ignored the
   `host` field the connector already accepted. An organization in the EU is
   not reachable on the US host. The connector test now reads the
   organization's own `links.regionUrl`, stores it, and the poller uses it.
2. **`/api/0/auth/`.** The connector test called it to name the account. It is
   not in the public schema — it is what the web UI's session uses. There is no
   documented whoami, so the token is now described by what it can reach: the
   organization and the scopes in `access`.
3. **`?query=me` on members, read as `role`.** Neither holds. The members query
   supports prefixes like `user.id:`, `email:` and `role:`, and "an
   unrecognised field returns no results"; the field is `orgRole`, not `role`.
   Both are gone, and `readonly` now comes from whether `access` contains any
   `:write` or `:admin` scope, which is a fact rather than a role mapping that
   is not in the schema.
4. **Severity from `level`.** `error` and `fatal` were critical and
   *everything else* was a warning, so a `debug` issue paged like a warning.
   All seven documented levels are now mapped, with an unknown one falling
   back to a warning rather than to critical.

Also made explicit rather than left to defaults: `sort=date`, `limit=100`, and
the organization slug is URL-escaped instead of pasted into the path.

`daemon/src/pollers/sentry.test.ts` pins all of it. Eight deliberate mutations
each fail it: `count` left as a string, severity hard-coded, `info` demoted to
a warning, an unescaped slug, a limit above the maximum, `sort=freq`, dedupe on
the id alone, and the hard-coded host in place of the region base.

**Not verified:** that sentry.io behaves as its own schema says, and the
`Link`-header paging, which is not followed — one poll takes up to 100
unresolved issues from the last hour, and an issue still happening returns with
a later `lastSeen` next time.

## The GitHub path

GitHub is reached through the `gh` CLI, not its REST API, so the thing to check
is the CLI's own manual rather than a schema. Checked against the installed
`gh` 2.89.0 (`gh pr create --help`, `gh api --help`, `gh help environment`) and,
for the two REST shapes behind it, GitHub's published OpenAPI description
(`github/rest-api-description`, `api.github.com.json`):

| Thing | Value | Where it came from |
| --- | --- | --- |
| Identity | `gh api user --jq .login`; `GET /user` is `users/get-authenticated` and `login` is required on the response | `gh api --help`; `api.github.com.json`, `private-user.required` |
| Draft PR | `--draft`, `--title`, `--body`, `--head`, `--base` | `gh pr create --help`, FLAGS |
| Output | "Upon success, the URL of the created pull request will be printed" | `gh pr create --help` |
| Base default | `gh-merge-base` branch config, then the repository's default branch | `gh pr create --help` |
| Base in REST | `base` is **required** by `POST /repos/{owner}/{repo}/pulls` | `api.github.com.json` |
| No prompting | `GH_PROMPT_DISABLED` disables interactive prompting | `gh help environment` |

The flags were all correct. Two things changed:

1. **Prompting.** `gh` prompts when it lacks a title, a body, or a pushed
   branch. The harness supplies all three, so in practice it did not prompt —
   but "in practice" is a poor guarantee for a path that runs unattended at
   three in the morning. `GH_PROMPT_DISABLED=1` and `NO_COLOR=1` are now set on
   every `gh` call, so a prompt is a failure rather than a hang.
2. **The base branch.** It was not passed, so the pull request targeted
   whatever `gh` decided. REST requires a base, and a fix cut from a release
   branch landing against `main` would be a wrong diff opened unattended. The
   base is now read from `refs/remotes/origin/HEAD` and named explicitly, with
   gh's own fallback left in place when that ref is not set.

The connector test also reports the token's scopes when `gh auth status` prints
them, which it does not for a fine-grained token or `GH_TOKEN`; that is
best-effort and never fatal.

`daemon/src/oncall/publish.test.ts` records the exact argv **and** the
environment of every `gh` call against a real bare git remote. Four deliberate
mutations each fail it: dropping the prompt-disabled environment, never passing
`--base`, reading the base from `HEAD` instead of `origin/HEAD`, and dropping
`--head`.

**Not verified:** GitHub's own behaviour. Nothing here has a token.

## Things the walkthroughs found

Kept here because they are the argument for having built it this way:

1. A session grant covered the whole shell (above).
2. Close-then-reopen left a healthy session marked `errored`: the old child's
   exit callback landed after the new runner was installed and wiped it.
3. A session reporting its built-in commands replaced the scanned catalogue,
   so the user's own skills and commands vanished from the slash menu.
4. The "Try it" button did not mark its incident as demo data, so on a real
   install it would have sent a real model after evidence that does not exist.
5. The emitted JSON Schema had two dangling `$ref`s, because each type was
   emitted in its own pass and nested afterwards.
6. The scrubber redacted `src/billing/resolvePlan.ts` as a high-entropy
   string, which would have destroyed the evidence triage depends on.

Each of the six now has a regression test, and each of those tests was
checked by reintroducing the original bug and watching it fail:

| Bug | Test |
| --- | --- |
| Grant covered the whole shell | `sessions/session.test.ts` — "a session grant for one command does not cover a different one" |
| Reopen marked a session errored | `sessions/session.test.ts` — "a replaced runner does not error the session it was replaced in" |
| Slash menu lost the person's commands | `catalog.test.ts` — three tests on merging the two lists |
| Simulated incident not marked demo | `oncall/publish.test.ts` — "a simulated incident is marked as demo data" |
| Dangling `$ref`s in the schema | `protocol.test.ts` — "resolves every reference it contains" |
| Scrubber ate a file path | `oncall/scrub.test.ts` — "leaves ordinary prose, paths and versions alone" |

A test that has never been seen to fail is a guess about what it covers, so
each was mutation-checked rather than taken on trust.
