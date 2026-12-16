/**
 * Emits a single JSON Schema document describing every domain type, RPC
 * method and notification. Fed to quicktype to generate Swift Codable types
 * so the Mac app and the daemon cannot drift.
 *
 * Everything is emitted in ONE pass with a shared definitions map. Emitting
 * each type separately and nesting the results produces $refs that point at
 * the root of a document that no longer exists, which leaves the published
 * schema with dangling references.
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { zodToJsonSchema } from 'zod-to-json-schema';
import { z } from 'zod';
import * as T from './types.js';
import { methods, notifications } from './rpc.js';

const domain: Record<string, z.ZodTypeAny> = {
  Session: T.Session,
  HarnessEvent: T.HarnessEvent,
  Approval: T.Approval,
  Policy: T.Policy,
  Integration: T.Integration,
  McpToolInfo: T.McpToolInfo,
  AgentInfo: T.AgentInfo,
  InvalidAgent: T.InvalidAgent,
  CommandInfo: T.CommandInfo,
  ProjectInfo: T.ProjectInfo,
  DoctorCheck: T.DoctorCheck,
  OnboardingState: T.OnboardingState,
  TriageResult: T.TriageResult,
};

const named: Record<string, z.ZodTypeAny> = { ...domain };
for (const [name, def] of Object.entries(methods)) {
  const key = name.replace(/[.-]/g, '_');
  named[`${key}_params`] = def.params;
  named[`${key}_result`] = def.result;
}
for (const [name, schema] of Object.entries(notifications)) {
  named[`notify_${name.replace(/[.-]/g, '_')}`] = schema;
}

// A root object that names every type, so the document has a single entry
// point (which quicktype needs) and every cross-reference resolves.
const root = z.object(
  Object.fromEntries(Object.entries(named).map(([k, v]) => [k, v])) as z.ZodRawShape,
);

const generated = zodToJsonSchema(root, {
  target: 'jsonSchema7',
  definitions: named,
  $refStrategy: 'root',
}) as Record<string, unknown>;

const doc = {
  $schema: 'http://json-schema.org/draft-07/schema#',
  title: 'HarnessProtocol',
  protocolVersion: T.PROTOCOL_VERSION,
  methodNames: Object.keys(methods),
  notificationNames: Object.keys(notifications),
  ...generated,
};

const out = resolve(process.argv[2] ?? 'dist/harness-protocol.schema.json');
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify(doc, null, 2));

const defs = (doc as { definitions?: Record<string, unknown> }).definitions ?? {};
console.log(`wrote ${out} (${Object.keys(defs).length} definitions)`);
