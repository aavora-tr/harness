/**
 * Emits a single JSON Schema document describing every domain type, RPC
 * method and notification. Fed to quicktype to generate Swift Codable types
 * so the Mac app and the daemon cannot drift.
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { zodToJsonSchema } from 'zod-to-json-schema';
import { z } from 'zod';
import * as T from './types.js';
import { methods, notifications } from './rpc.js';

const definitions: Record<string, unknown> = {};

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

for (const [name, schema] of Object.entries(domain)) {
  definitions[name] = zodToJsonSchema(schema, { name, target: 'jsonSchema7' });
}
for (const [name, def] of Object.entries(methods)) {
  const key = name.replace(/[.-]/g, '_');
  definitions[`${key}_params`] = zodToJsonSchema(def.params, { target: 'jsonSchema7' });
  definitions[`${key}_result`] = zodToJsonSchema(def.result, { target: 'jsonSchema7' });
}
for (const [name, schema] of Object.entries(notifications)) {
  const key = name.replace(/[.-]/g, '_');
  definitions[`notify_${key}`] = zodToJsonSchema(schema, { target: 'jsonSchema7' });
}

const doc = {
  $schema: 'http://json-schema.org/draft-07/schema#',
  title: 'HarnessProtocol',
  protocolVersion: T.PROTOCOL_VERSION,
  methods: Object.keys(methods),
  notifications: Object.keys(notifications),
  definitions,
};

const out = resolve(process.argv[2] ?? 'dist/harness-protocol.schema.json');
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify(doc, null, 2));
console.log(`wrote ${out} (${Object.keys(definitions).length} definitions)`);
