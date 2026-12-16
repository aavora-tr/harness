#!/usr/bin/env bash
# Checks that no fixture secret reached disk: the database, its write-ahead
# log, the daemon log or stdout. A clean result is only worth something if the
# check can find a secret at all, so it proves itself on a canary first.
set -uo pipefail

HOME_DIR="${1:-${HARNESS_HOME:-}}"
if [ -z "$HOME_DIR" ]; then
  echo "usage: leak-check.sh <harness-home> [extra files…]" >&2
  exit 2
fi
shift || true

SECRETS=(
  'AKIAIOSFODNN7EXAMPLE'
  'ghp_FAKEfake1234567890abcdefGHIJKLmnopQR'
  'sk-ant-api03-FAKEfakeFAKEfake1234567890abcdef'
  'sntryu_FAKEfake1234567890abcdef1234567890ab'
  'Sup3rS3cret'
  'dBjftJeZ4CVPmB92K27uhbUJU1p1r_wW1gFWFOEjXk'
  'oncall.engineer@example.com'
)

TARGETS=("$HOME_DIR/harness.db" "$HOME_DIR/harness.db-wal" "$HOME_DIR/daemon.log" "$@")

# Canary: if this is not found, the check itself is broken and a clean run
# below would mean nothing.
CANARY="$HOME_DIR/.leak-canary"
printf 'noise %s noise\n' "${SECRETS[0]}" > "$CANARY"
if ! LC_ALL=C grep -a -q -- "${SECRETS[0]}" "$CANARY"; then
  rm -f "$CANARY"
  echo "leak-check is broken: it cannot find a secret it just wrote" >&2
  exit 2
fi
rm -f "$CANARY"

fail=0
for sec in "${SECRETS[@]}"; do
  for f in "${TARGETS[@]}"; do
    [ -f "$f" ] || continue
    if LC_ALL=C grep -a -q -- "$sec" "$f"; then
      echo "LEAK  $(basename "$f")  <- ${sec:0:14}…"
      fail=1
    fi
  done
done

if [ $fail -eq 0 ]; then
  echo "clean: no fixture secret in the database, the write-ahead log or the logs"
fi
exit $fail
