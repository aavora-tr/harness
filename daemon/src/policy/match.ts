/**
 * Glob matching for Bash command patterns. `*` matches any run of characters
 * including spaces; everything else is literal. Matching is anchored and
 * case-sensitive, and runs against the command with whitespace collapsed so
 * `gh  pr   merge x` cannot slip past `gh pr merge *`.
 */
export function normalizeCommand(cmd: string): string {
  return cmd.trim().replace(/\s+/g, ' ');
}

export function globToRegExp(pattern: string): RegExp {
  const escaped = normalizeCommand(pattern)
    .split('*')
    .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .join('.*');
  return new RegExp(`^${escaped}$`);
}

export function matchesAny(command: string, patterns: string[]): string | null {
  const cmd = normalizeCommand(command);
  for (const p of patterns) {
    if (globToRegExp(p).test(cmd)) return p;
  }
  return null;
}

/**
 * A shell command can chain several commands. Every segment must pass, so a
 * denied command cannot ride along after an allowed one.
 */
export function splitSegments(command: string): string[] {
  return command
    .split(/\s*(?:&&|\|\||;|\||\n)\s*/g)
    .map((s) => s.trim())
    .filter(Boolean);
}
