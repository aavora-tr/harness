#!/usr/bin/env bash
# Drives the real daemon and the real web client in a real browser, then
# checks that no fixture secret reached disk. Everything runs against a
# throwaway HARNESS_HOME and a throwaway repository, so a run never touches
# the user's own state.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
WORK="${E2E_WORK:-$(mktemp -d -t harness-e2e.XXXXXX)}"
PORT="${E2E_PORT:-7799}"

HOME_DIR="$WORK/home"
REPO="$WORK/demo-repo"
CLAUDE_DIR="$WORK/claude"
SHOTS="${SHOTS:-$WORK/shots}"
mkdir -p "$HOME_DIR" "$SHOTS"

cleanup() {
  [ -n "${DAEMON_PID:-}" ] && kill "$DAEMON_PID" 2>/dev/null || true
  wait "${DAEMON_PID:-}" 2>/dev/null || true
}
trap cleanup EXIT

# A repository for the sessions to work in.
mkdir -p "$REPO/src/billing"
cat > "$REPO/README.md" <<'EOF'
# demo api
Example service used to try Harness.
EOF
cat > "$REPO/src/billing/resolvePlan.ts" <<'EOF'
export function resolvePlan(account) {
  return { tier: account.plan.tier };
}
EOF
git -C "$REPO" init -q -b main
git -C "$REPO" config user.email e2e@example.com
git -C "$REPO" config user.name "Harness e2e"
git -C "$REPO" add -A
git -C "$REPO" commit -qm "initial"

# Agents, a skill and a command, so discovery has something real to find.
mkdir -p "$CLAUDE_DIR/agents" "$CLAUDE_DIR/skills/deploy-check" "$CLAUDE_DIR/commands"
cat > "$CLAUDE_DIR/agents/reviewer.md" <<'EOF'
---
name: reviewer
description: Reviews a diff for correctness before it is proposed
model: opus
color: blue
---
Read the diff and say what is wrong with it.
EOF
cat > "$CLAUDE_DIR/agents/broken.md" <<'EOF'
---
name: broken
---
This one has no description, so it must be listed as invalid rather than hidden.
EOF
cat > "$CLAUDE_DIR/skills/deploy-check/SKILL.md" <<'EOF'
---
name: deploy-check
description: Check whether a deploy is safe to roll out
---
Look at recent deploys and error rates.
EOF
cat > "$CLAUDE_DIR/commands/standup.md" <<'EOF'
---
description: Draft today's standup from recent commits
---
Summarise what changed since yesterday.
EOF

export HARNESS_HOME="$HOME_DIR"
export HARNESS_CLAUDE_DIR="$CLAUDE_DIR"
export HARNESS_WEB_ROOT="$ROOT/web/dist"
export HARNESS_PORT="$PORT"
export HARNESS_TERMINAL=none
export HARNESS_MOCK_DELAY_MS=8
# The walkthroughs must be deterministic and must not spend model budget.
export HARNESS_FORCE_PROVIDER=mock

node "$ROOT/daemon/dist/main.js" > "$WORK/daemon.out" 2>&1 &
DAEMON_PID=$!

for _ in $(seq 1 50); do
  [ -f "$HOME_DIR/daemon.json" ] && break
  sleep 0.1
done
[ -f "$HOME_DIR/daemon.json" ] || { echo "the daemon did not start"; cat "$WORK/daemon.out"; exit 1; }

export DEMO_REPO="$REPO"
export SCRATCH="$WORK"
export SHOTS

failed=0
for script in onboarding sessions oncall; do
  echo
  echo "### $script"
  node "$ROOT/e2e/$script.mjs" || failed=1
done

echo
echo "### secrets"
"$ROOT/scripts/leak-check.sh" "$HOME_DIR" "$WORK/daemon.out" || failed=1

echo
echo "screenshots: $SHOTS"
[ $failed -eq 0 ] && echo "e2e passed" || echo "e2e FAILED"
exit $failed
