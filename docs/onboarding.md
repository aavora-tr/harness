# Onboarding

Eight steps, run on first launch and repeatable later from Settings. The point
is that nobody reaches the main window without knowing what the thing is
allowed to do.

## 1. Welcome

What Harness is, and what it never does: it will not merge a pull request,
deploy, restart a service or change cloud or database configuration; in
on-call mode every rule that would ask becomes a denial.

## 2. Check this Mac

A doctor run. Two checks are blocking:

- **Claude Code** must be installed — without it there is no agent.
- **git** must be present, and must support worktrees.

Everything else is a warning with a reason: `gh` missing means no draft pull
requests, `tmux` missing means the terminal hatch opens Terminal.app instead,
`aws` missing means no log reading. A warning never blocks Continue.

## 3. Model access

Either the Claude account already signed in to Claude Code on this machine
(the default — no key is stored, and `ANTHROPIC_API_KEY` is removed from the
session's environment so the CLI uses its own login), or an Anthropic API key,
which is verified against the API and stored in the Keychain.

## 4. Projects

At least one git repository. A path that does not exist and a folder that is
not a repository are each refused with a reason that says which. The default
branch is shown once a project is added, so it is obvious which repository was
picked up.

## 5. Connectors

Better Stack, Sentry, Meticulous, GitHub, AWS and MongoDB Atlas. Each can be
connected, put on demo data, or skipped. Demo data is labelled as such
everywhere it appears — in the card, in the session list and in the timeline —
and a demo connector's sessions never reach a real model.

Connecting is least-privilege by credential first: a read-only token is asked
for, and when a connector cannot offer one, the limitation is stated in the
card rather than hidden.

## 6. Review tools

Every tool each connector offers, with a risk tier read from the tool's own
annotations where it has them and from its name and description otherwise.
Two independent columns: what the tool may do in an interactive session, and
what it may do on-call.

- read → allow / allow
- write → ask / deny
- destructive → deny / deny, and the interactive column cannot be changed

Approving pins the tool's fingerprint. If the server later changes the tool's
description or schema, it reverts to denied and comes back for review.

## 7. On-call mode

What an on-call session may use, spelled out: which credentials are read-only,
and which connected ones are therefore withheld. Caps per incident (dollars,
turns, minutes). Shadow mode is **on** by default — triage runs and notifies,
but no pull request is ever opened and the diff is stored instead. On-call
itself is **off** by default.

The step says plainly that it only runs while the Mac is awake and the daemon
is running, and that nothing is detected while it is asleep.

## 8. Done

A summary of what was set up, and the Try-it button for injecting a demo
incident to watch the whole flow without waiting for a real alert.

## Afterwards

Settings has the same six areas plus a policy editor with export and import,
and a rerun of the whole walkthrough. The policy editor refuses to save a file
that does not parse, and an invalid policy on disk disables on-call rather
than falling back to something permissive.
