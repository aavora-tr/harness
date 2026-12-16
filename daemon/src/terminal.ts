import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { IS_MAC } from './paths.js';

const exec = promisify(execFile);

async function has(cmd: string): Promise<boolean> {
  try { await exec('which', [cmd]); return true; } catch { return false; }
}

/**
 * Opens the session in a real terminal: a tmux window when tmux is there,
 * otherwise Terminal.app. The daemon has already stopped the runner, so the
 * terminal and the runner never drive one session at once (ADR-003).
 */
export async function openTerminal(command: string): Promise<boolean> {
  if (process.env.HARNESS_TERMINAL === 'none') return true; // tests and headless hosts

  if (await has('tmux')) {
    try {
      await exec('tmux', ['new-window', '-d', '-n', 'harness', command]);
      return true;
    } catch { /* fall through */ }
  }
  if (IS_MAC) {
    try {
      const escaped = command.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
      await exec('osascript', ['-e', `tell application "Terminal" to do script "${escaped}"`,
        '-e', 'tell application "Terminal" to activate']);
      return true;
    } catch { return false; }
  }
  return false;
}
