import { describe, it, expect, afterEach } from 'vitest';
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tempDir, tempRepo, until } from '../testing.js';
import { scanAgents, scanCommands, scanFiles, fuzzyScore } from './scan.js';
import { CatalogWatcher } from './watcher.js';

const write = (p: string, s: string) => { mkdirSync(join(p, '..'), { recursive: true }); writeFileSync(p, s); };

const agentFile = (name: string, extra = '', body = '') =>
  `---\nname: ${name}\ndescription: Does ${name} things\n${extra}---\n${body}`;

let watcher: CatalogWatcher | null = null;
afterEach(() => { watcher?.stop(); watcher = null; });

describe('agent discovery', () => {
  it('reads user agents with model and colour', () => {
    const home = tempDir();
    process.env.HARNESS_CLAUDE_DIR = home;
    write(join(home, 'agents', 'reviewer.md'), agentFile('reviewer', 'model: opus\ncolor: blue\n'));
    const { agents } = scanAgents(null);
    expect(agents).toHaveLength(1);
    expect(agents[0]).toMatchObject({ name: 'reviewer', model: 'opus', color: 'blue', source: 'user' });
  });

  it('scans nested folders', () => {
    const home = tempDir();
    process.env.HARNESS_CLAUDE_DIR = home;
    write(join(home, 'agents', 'team', 'deep', 'nested.md'), agentFile('nested'));
    expect(scanAgents(null).agents.map((a) => a.name)).toContain('nested');
  });

  it('flags a custom prompt', () => {
    const home = tempDir();
    process.env.HARNESS_CLAUDE_DIR = home;
    write(join(home, 'agents', 'plain.md'), agentFile('plain'));
    write(join(home, 'agents', 'custom.md'), agentFile('custom', '', 'You are a specialist.'));
    const byName = Object.fromEntries(scanAgents(null).agents.map((a) => [a.name, a]));
    expect(byName.plain!.customPrompt).toBe(false);
    expect(byName.custom!.customPrompt).toBe(true);
  });

  it('lets a project agent win a name clash', () => {
    const home = tempDir();
    const project = tempDir();
    process.env.HARNESS_CLAUDE_DIR = home;
    write(join(home, 'agents', 'dup.md'), agentFile('dup'));
    write(join(project, '.claude', 'agents', 'dup.md'), agentFile('dup'));
    const { agents } = scanAgents(project);
    expect(agents.filter((a) => a.name === 'dup')).toHaveLength(1);
    expect(agents.find((a) => a.name === 'dup')!.source).toBe('project');
  });

  it('lists invalid agents with the reason', () => {
    const home = tempDir();
    process.env.HARNESS_CLAUDE_DIR = home;
    write(join(home, 'agents', 'nodesc.md'), '---\nname: nodesc\n---\n');
    write(join(home, 'agents', 'noname.md'), '---\ndescription: missing a name\n---\n');
    const { agents, invalid } = scanAgents(null);
    expect(agents).toHaveLength(0);
    expect(invalid.map((i) => i.reason).sort()).toEqual([
      'frontmatter is missing "description"',
      'frontmatter is missing "name"',
    ]);
  });
});

describe('skill and command discovery', () => {
  it('reads skills and commands, preferring the frontmatter name', () => {
    const home = tempDir();
    const project = tempDir();
    process.env.HARNESS_CLAUDE_DIR = home;
    write(join(home, 'skills', 'deploy-check', 'SKILL.md'),
      '---\nname: deploy-check\ndescription: Check a deploy\nargument-hint: "<env>"\n---\n');
    write(join(home, 'commands', 'standup.md'), '---\ndescription: Write a standup\n---\n');
    write(join(project, '.claude', 'skills', 'local', 'SKILL.md'),
      '---\ndescription: Project skill\n---\n');

    const cmds = scanCommands(project);
    const names = cmds.map((c) => c.name);
    expect(names).toContain('deploy-check');
    expect(names).toContain('standup');
    expect(names).toContain('local'); // folder name fallback
    expect(cmds.find((c) => c.name === 'deploy-check')!.argumentHint).toBe('<env>');
  });

  it('hides entries marked user-invocable: false', () => {
    const home = tempDir();
    process.env.HARNESS_CLAUDE_DIR = home;
    write(join(home, 'skills', 'internal', 'SKILL.md'),
      '---\nname: internal\ndescription: hidden\nuser-invocable: false\n---\n');
    expect(scanCommands(null).map((c) => c.name)).not.toContain('internal');
  });
});

describe('file picker', () => {
  it('fuzzy matches and ranks', () => {
    const repo = tempRepo({ 'src/index.ts': '', 'src/deep/handler.ts': '', 'README.md': '' });
    const all = scanFiles(repo, '');
    expect(all).toContain('README.md');
    expect(scanFiles(repo, 'handler')).toContain('src/deep/handler.ts');
    expect(scanFiles(repo, 'sdhan')).toContain('src/deep/handler.ts');
    expect(scanFiles(repo, 'zzzz')).toHaveLength(0);
  });

  it('skips .git and node_modules', () => {
    const repo = tempRepo({ 'a.ts': '', 'node_modules/pkg/index.js': '' });
    const files = scanFiles(repo, '');
    expect(files.some((f) => f.startsWith('node_modules'))).toBe(false);
    expect(files.some((f) => f.startsWith('.git'))).toBe(false);
  });

  it('scores a direct hit better than a scattered one', () => {
    expect(fuzzyScore('src/handler.ts', 'handler')).toBeLessThan(fuzzyScore('src/handler.ts', 'srcts'));
  });
});

describe('watcher', () => {
  it('reports a new agent file within two seconds', async () => {
    const home = tempDir();
    process.env.HARNESS_CLAUDE_DIR = home;
    mkdirSync(join(home, 'agents'), { recursive: true });

    const seen: string[] = [];
    watcher = new CatalogWatcher((what) => seen.push(what));
    watcher.start([]);
    await new Promise((r) => setTimeout(r, 300));

    writeFileSync(join(home, 'agents', 'fresh.md'), agentFile('fresh'));
    await until(() => seen.length > 0, 2000, 'the watcher to fire');

    expect(scanAgents(null).agents.map((a) => a.name)).toContain('fresh');
  });

  it('reports a removed agent file', async () => {
    const home = tempDir();
    process.env.HARNESS_CLAUDE_DIR = home;
    mkdirSync(join(home, 'agents'), { recursive: true });
    const file = join(home, 'agents', 'temp.md');
    writeFileSync(file, agentFile('temp'));

    const seen: string[] = [];
    watcher = new CatalogWatcher((what) => seen.push(what));
    watcher.start([]);
    await new Promise((r) => setTimeout(r, 300));

    rmSync(file);
    await until(() => seen.length > 0, 2000, 'the watcher to fire on delete');
    expect(scanAgents(null).agents).toHaveLength(0);
  });
});
