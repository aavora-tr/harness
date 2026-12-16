#!/usr/bin/env bash
# Starts the daemon with the web client it just built, and prints the URL.
set -euo pipefail
root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
export HARNESS_WEB_ROOT="${HARNESS_WEB_ROOT:-$root/web/dist}"
export HARNESS_LOG_STDOUT="${HARNESS_LOG_STDOUT:-1}"
exec node "$root/daemon/dist/main.js"
