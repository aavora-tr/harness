// Generates the Swift model types from the protocol's JSON Schema, so the
// SwiftUI client and the daemon cannot drift apart by hand-editing.
//
// The schema's root already names every type, which is the single entry point
// quicktype needs.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const schemaPath = join(root, 'dist/harness-protocol.schema.json');
const outPath = join(root, 'apps/mac/Harness/Generated/Protocol.swift');

const schema = JSON.parse(readFileSync(schemaPath, 'utf8'));
const names = Object.keys(schema.definitions ?? {});
if (names.length === 0) throw new Error('the schema has no definitions');

mkdirSync(dirname(outPath), { recursive: true });
// Not --just-types: the protocol has a few deliberately free-form fields
// (an event payload, a tool's input), and with --just-types quicktype renders
// them as `Any` and then silently drops Codable from every type in the file.
// Without it they become JSONAny and everything stays decodable.
execFileSync('npx', [
  '-y', 'quicktype@23',
  '--lang', 'swift', '--src-lang', 'schema',
  '--struct-or-class', 'struct',
  '--density', 'dense', '--access-level', 'public',
  '--swift-5-support',
  '-o', outPath, schemaPath,
], { stdio: 'inherit', cwd: root });

const generated = readFileSync(outPath, 'utf8');
const codables = (generated.match(/: Codable/g) ?? []).length;
if (codables < names.length / 2) {
  throw new Error(`only ${codables} Codable types for ${names.length} definitions: `
    + 'quicktype probably fell back to Any — check for untyped fields');
}

const banner = `// Generated from the protocol's JSON Schema by scripts/gen-swift.mjs.
// Do not edit: run \`make swift-types\` after changing packages/protocol.
// Definitions: ${names.length}. Codable types: ${codables}.
`;
writeFileSync(outPath, banner + generated);
console.log(`wrote ${outPath} (${names.length} definitions, ${codables} Codable types)`);
