#!/usr/bin/env bash
# Installs a launch agent so the daemon comes back after a reboot. It runs as
# the user, never as root: it needs exactly the access the user already has.
set -euo pipefail

APP="${1:-/Applications/Harness.app}"
PLIST="$HOME/Library/LaunchAgents/dev.harness.daemon.plist"
RES="$APP/Contents/Resources/Daemon"

[ -x "$RES/bin/node" ] || { echo "no bundled daemon in $APP; run make app" >&2; exit 1; }
mkdir -p "$HOME/Library/LaunchAgents" "$HOME/.harness"

cat > "$PLIST" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>dev.harness.daemon</string>
  <key>ProgramArguments</key>
  <array>
    <string>$RES/bin/node</string>
    <string>$RES/dist/main.js</string>
  </array>
  <key>EnvironmentVariables</key>
  <dict>
    <key>HARNESS_WEB_ROOT</key><string>$RES/web</string>
  </dict>
  <key>RunAtLoad</key><true/>
  <key>KeepAlive</key>
  <dict><key>SuccessfulExit</key><false/></dict>
  <key>StandardOutPath</key><string>$HOME/.harness/daemon.out</string>
  <key>StandardErrorPath</key><string>$HOME/.harness/daemon.err</string>
  <!-- On-call only runs while this Mac is awake. Nothing is detected while it
       is asleep, and the agent does not keep the machine awake. -->
</dict>
</plist>
PLIST

launchctl unload "$PLIST" 2>/dev/null || true
launchctl load "$PLIST"
echo "launch agent installed: $PLIST"
echo "remove it with: make uninstall-agent"
