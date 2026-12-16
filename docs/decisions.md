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
5. **The Better Stack and Meticulous REST endpoints.** Sentry's and GitHub's
   were checked against their public documentation. **Meticulous's is a
   guess** — treat `daemon/src/pollers/real.ts` as unconfirmed for that one
   connector until someone runs it with a real token.
6. **`gh pr create` against GitHub.** It is tested against a real bare git
   remote and a recording `gh` that captures the exact argv, which proves the
   arguments and that nothing merges, but not GitHub's own behaviour.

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
