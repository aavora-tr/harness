import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join, basename, extname, relative } from 'node:path';
import { homedir } from 'node:os';
import matter from 'gray-matter';
import type { AgentInfo, CommandInfo, InvalidAgent } from '@harness/protocol';

export const userClaudeDir = (): string => process.env.HARNESS_CLAUDE_DIR ?? join(homedir(), '.claude');
export const projectClaudeDir = (project: string): string => join(project, '.claude');

function walk(dir: string, ext: string, depth = 0): string[] {
  if (depth > 6 || !existsSync(dir)) return [];
  const out: string[] = [];
  let entries: string[];
  try { entries = readdirSync(dir); } catch { return []; }
  for (const name of entries) {
    if (name.startsWith('.')) continue;
    const full = join(dir, name);
    let st;
    try { st = statSync(full); } catch { continue; }
    if (st.isDirectory()) out.push(...walk(full, ext, depth + 1));
    else if (extname(name) === ext) out.push(full);
  }
  return out;
}

interface Frontmatter {
  name?: unknown; description?: unknown; model?: unknown; color?: unknown;
  'argument-hint'?: unknown; 'user-invocable'?: unknown;
}

function parse(file: string): { data: Frontmatter; body: string } | null {
  try {
    const raw = readFileSync(file, 'utf8');
    const parsed = matter(raw);
    return { data: parsed.data as Frontmatter, body: parsed.content.trim() };
  } catch {
    return null;
  }
}

const asString = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim() : null);

export interface AgentScan { agents: AgentInfo[]; invalid: InvalidAgent[] }

/**
 * Agents come from ~/.claude/agents (scanned recursively) and the project's
 * .claude/agents. The project definition wins a name clash, matching Claude
 * Code's precedence.
 */
export function scanAgents(project: string | null): AgentScan {
  const found = new Map<string, AgentInfo>();
  const invalid: InvalidAgent[] = [];

  const sources: { dir: string; source: 'user' | 'project' }[] = [
    { dir: join(userClaudeDir(), 'agents'), source: 'user' },
  ];
  if (project) sources.push({ dir: join(projectClaudeDir(project), 'agents'), source: 'project' });

  for (const { dir, source } of sources) {
    for (const file of walk(dir, '.md')) {
      const parsed = parse(file);
      if (!parsed) { invalid.push({ path: file, reason: 'could not be read' }); continue; }
      const name = asString(parsed.data.name);
      const description = asString(parsed.data.description);
      if (!name) { invalid.push({ path: file, reason: 'frontmatter is missing "name"' }); continue; }
      if (!description) { invalid.push({ path: file, reason: 'frontmatter is missing "description"' }); continue; }
      // Project wins over user on a clash.
      const existing = found.get(name);
      if (existing && existing.source === 'project' && source === 'user') continue;
      found.set(name, {
        name, description,
        model: asString(parsed.data.model),
        color: asString(parsed.data.color),
        source, path: file,
        customPrompt: parsed.body.length > 0,
      });
    }
  }

  const agents = [...found.values()].sort((a, b) => a.name.localeCompare(b.name));
  return { agents, invalid };
}

/**
 * Skills and commands available before a session starts. Once the session's
 * init message arrives, its slash_commands list replaces this.
 */
export function scanCommands(project: string | null): CommandInfo[] {
  const out = new Map<string, CommandInfo>();

  const skillDirs: { dir: string; source: CommandInfo['source'] }[] = [
    { dir: join(userClaudeDir(), 'skills'), source: 'user-skill' },
  ];
  const commandDirs: { dir: string; source: CommandInfo['source'] }[] = [
    { dir: join(userClaudeDir(), 'commands'), source: 'user-command' },
  ];
  if (project) {
    skillDirs.push({ dir: join(projectClaudeDir(project), 'skills'), source: 'project-skill' });
    commandDirs.push({ dir: join(projectClaudeDir(project), 'commands'), source: 'project-command' });
  }

  for (const { dir, source } of skillDirs) {
    if (!existsSync(dir)) continue;
    for (const file of walk(dir, '.md')) {
      if (basename(file) !== 'SKILL.md') continue;
      const parsed = parse(file);
      if (!parsed) continue;
      if (parsed.data['user-invocable'] === false) continue;
      const folder = basename(join(file, '..'));
      const name = asString(parsed.data.name) ?? folder;
      out.set(name, {
        name,
        description: asString(parsed.data.description) ?? '',
        argumentHint: asString(parsed.data['argument-hint']),
        source,
      });
    }
  }

  for (const { dir, source } of commandDirs) {
    if (!existsSync(dir)) continue;
    for (const file of walk(dir, '.md')) {
      const parsed = parse(file);
      if (!parsed) continue;
      if (parsed.data['user-invocable'] === false) continue;
      const name = asString(parsed.data.name) ?? basename(file, '.md');
      out.set(name, {
        name,
        description: asString(parsed.data.description) ?? '',
        argumentHint: asString(parsed.data['argument-hint']),
        source,
      });
    }
  }

  return [...out.values()].sort((a, b) => a.name.localeCompare(b.name));
}

/** Files in the worktree, for the @ picker. Cheap fuzzy subsequence match. */
export function scanFiles(root: string, query: string, limit = 50): string[] {
  if (!existsSync(root)) return [];
  const results: string[] = [];
  const q = query.toLowerCase();

  const walkFiles = (dir: string, depth: number): void => {
    if (results.length >= 2000 || depth > 8) return;
    let entries: string[];
    try { entries = readdirSync(dir); } catch { return; }
    for (const name of entries) {
      if (name === '.git' || name === 'node_modules' || name === '.harness' || name === 'dist') continue;
      const full = join(dir, name);
      let st;
      try { st = statSync(full); } catch { continue; }
      if (st.isDirectory()) walkFiles(full, depth + 1);
      else results.push(relative(root, full));
    }
  };
  walkFiles(root, 0);

  if (!q) return results.slice(0, limit);
  const scored = results
    .map((p) => ({ p, score: fuzzyScore(p.toLowerCase(), q) }))
    .filter((r) => r.score >= 0)
    .sort((a, b) => a.score - b.score || a.p.length - b.p.length);
  return scored.slice(0, limit).map((r) => r.p);
}

/** Lower is better; -1 means no match. */
export function fuzzyScore(haystack: string, needle: string): number {
  if (!needle) return 0;
  const direct = haystack.indexOf(needle);
  if (direct >= 0) return direct;
  let hi = 0, score = 0, last = -1;
  for (const ch of needle) {
    const found = haystack.indexOf(ch, hi);
    if (found < 0) return -1;
    score += found - last;
    last = found;
    hi = found + 1;
  }
  return 1000 + score;
}
