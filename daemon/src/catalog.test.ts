import { describe, it, expect, afterEach } from 'vitest';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { makeDaemon, tempRepo, tempDir, type TestDaemon } from './testing.js';
import { createApp } from './app.js';

/**
 * The slash menu is built from two lists: what was found on disk (the
 * person's own skills and commands) and what the running session reports
 * (its built-ins). A session reporting its built-ins must not make the
 * person's own disappear — that is what they opened the menu for.
 */

let td: TestDaemon | null = null;
afterEach(() => { td?.close(); td = null; });

function withCatalog(): { repo: string; claudeDir: string } {
  const claudeDir = tempDir('harness-claude-');
  mkdirSync(join(claudeDir, 'commands'), { recursive: true });
  mkdirSync(join(claudeDir, 'skills', 'deploy-check'), { recursive: true });
  writeFileSync(join(claudeDir, 'commands', 'standup.md'),
    '---\ndescription: Draft today\'s standup\n---\nSummarise.\n');
  writeFileSync(join(claudeDir, 'skills', 'deploy-check', 'SKILL.md'),
    '---\nname: deploy-check\ndescription: Check whether a deploy is safe\n---\nLook.\n');
  process.env.HARNESS_CLAUDE_DIR = claudeDir;
  return { repo: tempRepo(), claudeDir };
}

describe('the command catalogue', () => {
  it('merges the session\'s built-ins with the person\'s own, theirs first', async () => {
    const { repo } = withCatalog();
    const t = makeDaemon();
    td = t;
    const app = createApp(t.daemon);
    t.track({ shutdown: () => app.shutdown() });

    const session = await app.sessions.create({ project: repo, prompt: 'Hello.' });
    // The session reports what it offers, as the SDK's init message does.
    app.sessions.sdkCommands.set(session.id, ['/clear', '/compact', '/help', '/review']);

    const result = await app.handlers.dispatch('catalog.commands', {
      project: repo, sessionId: session.id,
    }) as { commands: { name: string; source: string; description: string }[] };

    const names = result.commands.map((c) => c.name);
    expect(names).toContain('standup');
    expect(names).toContain('deploy-check');
    expect(names).toContain('clear');

    // The person's own come first; the session's built-ins sit below them.
    expect(names.indexOf('standup')).toBeLessThan(names.indexOf('clear'));

    // Their real descriptions survive, rather than being replaced by the
    // generic one given to a command only the session knows about.
    const standup = result.commands.find((c) => c.name === 'standup')!;
    expect(standup.description).toContain('standup');
    expect(standup.description).not.toContain('Provided by the session');
  });

  it('lists the person\'s own even when no session is running', async () => {
    const { repo } = withCatalog();
    const t = makeDaemon();
    td = t;
    const app = createApp(t.daemon);
    t.track({ shutdown: () => app.shutdown() });

    const result = await app.handlers.dispatch('catalog.commands', {
      project: repo, sessionId: null,
    }) as { commands: { name: string }[] };
    expect(result.commands.map((c) => c.name)).toEqual(
      expect.arrayContaining(['standup', 'deploy-check']));
  });

  it('does not list the same command twice when both lists have it', async () => {
    const { repo } = withCatalog();
    const t = makeDaemon();
    td = t;
    const app = createApp(t.daemon);
    t.track({ shutdown: () => app.shutdown() });

    const session = await app.sessions.create({ project: repo, prompt: 'Hello.' });
    app.sessions.sdkCommands.set(session.id, ['/standup', '/clear']);

    const result = await app.handlers.dispatch('catalog.commands', {
      project: repo, sessionId: session.id,
    }) as { commands: { name: string; description: string }[] };

    const standups = result.commands.filter((c) => c.name === 'standup');
    expect(standups).toHaveLength(1);
    // The one found on disk wins, because it has the real description.
    expect(standups[0]!.description).not.toContain('Provided by the session');
  });
});
