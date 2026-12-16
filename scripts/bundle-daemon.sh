#!/usr/bin/env bash
# Copies the daemon, the web client and a Node runtime into Harness.app, so the
# app has no dependency on whatever Node the user happens to have.
set -euo pipefail

APP="${1:?usage: bundle-daemon.sh <path to Harness.app>}"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
RES="$APP/Contents/Resources/Daemon"

[ -d "$APP" ] || { echo "no app bundle at $APP" >&2; exit 1; }
[ -f "$ROOT/daemon/dist/main.js" ] || { echo "run make build first" >&2; exit 1; }

rm -rf "$RES"
mkdir -p "$RES/dist" "$RES/bin" "$RES/web"

cp -R "$ROOT/daemon/dist/." "$RES/dist/"
cp -R "$ROOT/web/dist/." "$RES/web/"
cp -R "$ROOT/daemon/node_modules" "$RES/node_modules"

NODE_BIN="$(command -v node)"
cp "$NODE_BIN" "$RES/bin/node"
chmod +x "$RES/bin/node"

echo "bundled the daemon into $APP"
echo "  node:    $("$RES/bin/node" --version)"
echo "  daemon:  $(du -sh "$RES/dist" | cut -f1)"
