# Harness

Run a lot of coding agents at once without losing track of what they are
doing, and let them triage production alerts overnight without letting them
touch production.

Two things in one:

- **Many sessions, one person.** Each session gets its own git worktree and
  branch, so they cannot touch each other's files. The sidebar sorts them by
  what needs you: a decision, an answer, an error, a review. Nothing a session
  does outside policy happens without you saying so.
- **On-call mode.** When an incident opens, Harness triages it unattended:
  reads the evidence, says whether it looks like code or infrastructure, and
  either leaves you a note or writes a fix in a branch. It never merges, never
  deploys, and in shadow mode it never even opens a pull request.

## Try it

```bash
make install
make dev
```

Open the URL it prints. The token is in the URL once; the client stores it and
strips it from the address bar.

You do not need an API key or any connector to see the whole thing work:
onboarding offers demo data for every connector, and the Try-it button on the
last step injects an incident.

## Building the Mac app

```bash
make app
```

Needs macOS, Xcode and `xcodegen`. The daemon, the web client and a Node
runtime are bundled into `Harness.app`, so it has no dependency on whatever
Node happens to be installed. `make install-app` copies it to `/Applications`
and installs a launch agent so the daemon survives a reboot;
`make uninstall-agent` removes it.

**The Mac app has never been compiled.** It was written on Linux against the
same protocol, with its types generated from the protocol's JSON Schema, and
it is a reviewed draft rather than a tested client. See
[docs/decisions.md](docs/decisions.md).

## Checking it

```bash
make check
```

- 138 unit tests across the protocol, the policy engine, the store, sessions,
  discovery, the scrubber, the publishing path, and a contract test per
  connector (Sentry, Better Stack, Meticulous, GitHub, AWS, Atlas).
- 100 checks driving the real daemon and the real web client in a real
  browser: onboarding (41), sessions and approvals (32), on-call (27).
- A leak check that greps the database, its write-ahead log and the logs for
  the fixture secrets — and proves it can find one before reporting none.

Everything runs against a throwaway home directory and a throwaway
repository, and never spends model budget: the walkthroughs use a scripted
provider that really executes its tools.

## What it will not do

1. Nothing merges a pull request, deploys, restarts a service or changes
   cloud or database configuration.
2. On-call sessions get read-only credentials, plus GitHub limited to
   branches and draft pull requests.
3. In on-call mode every rule that would ask is treated as a denial.
4. Secrets are never written outside the Keychain, never logged, and never
   sent to the model.

Each one has a test that fails if it is broken.

## Layout

```
packages/protocol   types, the RPC surface, JSON Schema emitter
daemon              the product: sessions, policy, pollers, on-call, storage
web                 the web client the daemon serves (Preact)
apps/mac            the SwiftUI client (unverified)
e2e                 browser walkthroughs
scripts             e2e driver, leak check, Swift codegen, packaging
docs                architecture, onboarding, decisions
```

- [docs/architecture.md](docs/architecture.md) — how it fits together and why
- [docs/onboarding.md](docs/onboarding.md) — the eight steps
- [docs/decisions.md](docs/decisions.md) — every deviation, every open choice,
  and everything that is not verified

## Requirements

Node 22 or newer, pnpm, git with worktree support, and Claude Code installed
and signed in (or an Anthropic API key). `gh`, `tmux` and the AWS CLI are
optional; onboarding says what each one is missing.
