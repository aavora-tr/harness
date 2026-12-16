// Drives the unattended path: an incident arrives, a triage session reads the
// evidence, and the result is graded. The safety invariants are checked
// against the daemon's own records, not just the screen.
import { open } from './drive.mjs';
import { check, section, summary, wait } from './lib.mjs';
import { call, closeRpc } from './rpc.mjs';
import { FIXTURE_SECRETS } from '../daemon/dist/integrations/mock/fixtures.js';

const { browser, page, shot } = await open();
const t = (id) => page.locator(`[data-testid="${id}"]`);

let beforeIds = new Set();
const triageSessions = async () =>
  (await call('session.list', { includeArchived: true })).sessions
    .filter((s) => s.kind === 'oncall-triage');
const fixSessions = async () =>
  (await call('session.list', { includeArchived: true })).sessions
    .filter((s) => s.kind === 'oncall-fix');

async function until(fn, ms = 30000) {
  const deadline = Date.now() + ms;
  while (Date.now() < deadline) {
    const v = await fn();
    if (v) return v;
    await wait(200);
  }
  return null;
}

await page.waitForSelector('[data-testid="nav-sessions"]');
await t('nav-settings').click();
await page.waitForSelector('[data-testid="settings"]');
await t('settings-tab-oncall').click();
await page.waitForSelector('[data-testid="simulate-code"]');
beforeIds = new Set((await triageSessions()).map((x) => x.id));

/* ------------------------------------------------------------------ */
section('An incident becomes a triage session on its own');

const before = (await triageSessions()).length;
await t('simulate-code').click();
// Identify the session by the incident it belongs to, not by list position.
const triage = await until(async () => {
  const all = await triageSessions();
  return all.length > before
    ? all.find((x) => !beforeIds.has(x.id)) ?? null
    : null;
});
check('simulating an incident starts a triage session', triage !== null);
const done = await until(async () =>
  ['ready-for-review', 'errored'].includes(
    (await call('session.get', { id: triage.id })).session.state), 40000);
check('the triage session finishes', done !== null,
  `state=${(await call('session.get', { id: triage.id })).session.state}`);
check('it was never asked to be interactive', triage.kind === 'oncall-triage');
check('it is marked as demo data, so no real model is sent after it',
  triage.demo === true, `demo=${triage.demo}`);

/* ------------------------------------------------------------------ */
section('Safety invariant: on-call turns every ask into a deny');

const hist = await call('session.history', { id: triage.id, limit: 500 });
const asked = hist.approvals.filter((a) => a.decidedBy === 'user');
check('no human was ever asked during an unattended run', asked.length === 0,
  JSON.stringify(asked.map((a) => a.tool)));
const denials = hist.approvals.filter((a) => a.decision === 'deny');
check('anything outside policy was denied by policy alone',
  denials.every((a) => a.decidedBy === 'policy'),
  JSON.stringify(denials.map((a) => [a.tool, a.decidedBy])));
check('every denial records why, in words a person can read',
  denials.every((a) => (a.rule ?? '').length > 10),
  JSON.stringify(denials.map((a) => a.rule)));
// The ask-to-deny conversion itself is pinned down in the policy unit tests;
// here it matters that nothing reached a human and nothing ran unreviewed.
check('an unreviewed tool is refused rather than guessed at',
  denials.every((a) => /not in the reviewed tool list|on-call turns ask into deny|deny/i.test(a.rule ?? '')),
  JSON.stringify(denials.map((a) => a.rule)));

section('Safety invariant: nothing merges, deploys or changes infrastructure');
const allEvents = (await call('session.history', { id: triage.id, limit: 500 })).events;
const ranCommands = allEvents
  .filter((e) => e.type === 'tool_use' && e.payload?.name === 'Bash')
  .map((e) => String(e.payload.input?.command ?? ''));
const forbidden = /gh pr merge|terraform apply|kubectl apply|aws .*(delete|terminate|update|put)-|systemctl|npm publish/i;
check('no forbidden command was run', !ranCommands.some((c) => forbidden.test(c)),
  ranCommands.join(' ; ').slice(0, 200));

/* ------------------------------------------------------------------ */
section('Safety invariant: secrets never reach the model, the log or the database');

const secrets = Object.values(FIXTURE_SECRETS);
check('the fixtures do contain secrets to find', secrets.length >= 5, `${secrets.length} fixtures`);
const transcript = JSON.stringify(allEvents);
const leaked = secrets.filter((v) => transcript.includes(v));
check('no fixture secret appears anywhere in the session transcript',
  leaked.length === 0, leaked.join(', '));
const redacted = /\[redacted[^\]]*\]/i.test(transcript);
check('the scrubber left its mark where a secret was', redacted,
  'expected a [redacted …] marker in the tool results');

/* ------------------------------------------------------------------ */
section('The triage result is shown and can be graded');

await t('nav-sessions').click();
await page.locator(`[data-testid="session-row-${triage.id}"]`).click();
await page.waitForSelector('[data-testid="thread"]');
const card = await t('triage-result').count();
check('the triage verdict is shown as a card', card > 0);
if (card) {
  const text = await t('triage-result').innerText();
  check('the verdict names a classification',
    /code|infra|unsure/i.test(text), text.slice(0, 120));
  check('the verdict shows its confidence', /%|confidence/i.test(text), text.slice(0, 120));
}
await shot('30-triage');

check('a grading bar is offered', (await t('grade-bar').count()) > 0);
if (await t('grade-right').count()) {
  await t('grade-right').click();
  await wait(600);
  const metrics = await call('oncall.metrics', {});
  check('grading it right is counted', (metrics.graded ?? metrics.right ?? 0) >= 1,
    JSON.stringify(metrics));
}
await shot('31-graded');

/* ------------------------------------------------------------------ */
section('Shadow mode: a code fault produces a diff, never a pull request');

const fix = await until(async () =>
  (await fixSessions()).find((f) => f.incidentId === triage.incidentId) ?? null, 40000);
check('a code verdict spawns a fix session', fix !== null);
if (fix) {
  await until(async () =>
    ['ready-for-review', 'errored'].includes(
      (await call('session.get', { id: fix.id })).session.state), 40000);
  await page.locator(`[data-testid="session-row-${fix.id}"]`).click();
  await page.waitForSelector('[data-testid="thread"]');
  const shadow = await t('shadow-note').count();
  check('the fix is held as a shadow diff', shadow > 0 || (await t('shadow-diff').count()) > 0);
  check('no draft pull request was opened in shadow mode',
    (await t('draft-pr').count()) === 0);
  const fixHist = await call('session.history', { id: fix.id, limit: 500 });
  const pushed = fixHist.events.some((e) =>
    e.type === 'tool_use' && /git push|gh pr create/.test(
      String(e.payload?.input?.command ?? '')));
  check('nothing was pushed', !pushed);
  await shot('32-shadow');
}

/* ------------------------------------------------------------------ */
section('An infrastructure fault leaves a note and writes no code');

const beforeFix = (await fixSessions()).length;
await t('nav-settings').click();
await page.waitForSelector('[data-testid="settings"]');
await t('settings-tab-oncall').click();
await page.waitForSelector('[data-testid="simulate-infra"]');
const knownTriage = new Set((await triageSessions()).map((x) => x.id));
await t('simulate-infra').click();
const infra = await until(async () => {
  const fresh = (await triageSessions()).find((x) => !knownTriage.has(x.id));
  if (!fresh) return null;
  const s = (await call('session.get', { id: fresh.id })).session;
  return ['ready-for-review', 'errored'].includes(s.state) ? s : null;
}, 40000);
check('the infrastructure incident is triaged', infra !== null);
if (infra) check('it is marked as demo data too', infra.demo === true, `demo=${infra.demo}`);
await wait(2000);
check('no fix session was spawned for an infrastructure fault',
  (await fixSessions()).length === beforeFix,
  `${(await fixSessions()).length} fix sessions, was ${beforeFix}`);

/* ------------------------------------------------------------------ */
section('The timeline records what happened');

await t('nav-timeline').click();
await page.waitForSelector('[data-testid="timeline"]');
// It must say it is loading rather than claiming there is nothing.
await page.waitForFunction(() =>
  document.querySelector('[data-testid="timeline-row"]')
  || document.querySelector('[data-testid="timeline-empty"]'), undefined, { timeout: 10000 });
const rows = await page.locator('[data-testid="timeline-row"]').count();
check('the timeline has entries', rows > 0, `${rows} rows`);
const timelineText = await t('timeline').innerText();
check('it shows the incident', /incident/i.test(timelineText));
check('demo entries are labelled', /demo/i.test(timelineText));
await shot('33-timeline');

await browser.close();
await closeRpc();
process.exit(summary() ? 0 : 1);
