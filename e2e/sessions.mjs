// Drives the parts of Harness a person actually uses day to day: making a
// session, watching it stream, approving a tool it is not allowed to run on its
// own, the slash and @ menus, the diff, the sidebar's grouping and badge, and
// closing then reopening a session.
import { open } from './drive.mjs';
import { check, section, summary, wait } from './lib.mjs';
import { call, closeRpc } from './rpc.mjs';
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';

const DEMO_REPO = process.env.DEMO_REPO;
const { browser, page, shot } = await open();
const t = (id) => page.locator(`[data-testid="${id}"]`);
const git = (args, cwd = DEMO_REPO) =>
  execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();

/** Make a session through the dialog and return its id. */
async function newSession(prompt, agent = '') {
  const before = new Set((await call('session.list', { includeArchived: true }))
    .sessions.map((s) => s.id));
  await t('new-session').click();
  await page.waitForSelector('[data-testid="new-prompt"]');
  if (agent) await t('new-agent').selectOption(agent);
  await t('new-prompt').fill(prompt);
  await t('new-create').click();
  await page.waitForSelector('[data-testid="thread"]', { timeout: 15000 });
  for (let i = 0; i < 60; i++) {
    const after = (await call('session.list', { includeArchived: true })).sessions;
    const fresh = after.find((s) => !before.has(s.id));
    if (fresh) return fresh.id;
    await wait(100);
  }
  throw new Error('no new session appeared');
}

const stateOf = async (id) =>
  (await call('session.list', { includeArchived: true })).sessions.find((s) => s.id === id)?.state;

async function untilState(id, want, ms = 20000) {
  const deadline = Date.now() + ms;
  while (Date.now() < deadline) {
    if (await stateOf(id) === want) return true;
    await wait(120);
  }
  return false;
}

await page.waitForSelector('[data-testid="nav-sessions"]');

/* ------------------------------------------------------------------ */
section('A session gets its own worktree and streams');

const branchesBefore = git(['branch', '--list', 'harness/*']);
const id1 = await newSession(
  'Add a greeting.\n@@write path=src/hello.ts content=export const hello = () => "hi";\n@@bash cmd=git status --short');
check('the session reaches ready-for-review', await untilState(id1, 'ready-for-review'),
  `state=${await stateOf(id1)}`);
check('assistant text was streamed into the thread',
  (await t('assistant-message').count()) > 0);
check('the tool calls it made are shown', (await t('tool-call').count()) >= 2);

const s1 = (await call('session.list', { includeArchived: true })).sessions.find((s) => s.id === id1);
check('it was given its own branch', /^harness\//.test(s1.branch ?? ''), s1.branch);
check('that branch did not exist before', !branchesBefore.includes(s1.branch));
check('its worktree is outside the main checkout',
  s1.worktreePath !== DEMO_REPO && s1.worktreePath.length > 0, s1.worktreePath);
check('the file it wrote is in its worktree, not the main checkout',
  existsSync(`${s1.worktreePath}/src/hello.ts`) && !existsSync(`${DEMO_REPO}/src/hello.ts`));
await shot('20-session-streamed');

section('The diff shows what the session changed');
const diff = await call('session.diff', { id: id1 });
check('the daemon reports the new file in the diff',
  diff.files.some((f) => f.path === 'src/hello.ts'), JSON.stringify(diff.files));
check('the diff is visible in the UI', await t('diff-aside').isVisible());
check('the UI names the changed file',
  (await t('diff-aside').innerText()).includes('hello.ts'));

/* ------------------------------------------------------------------ */
section('A tool outside policy stops and asks');

const id2 = await newSession('Clean up.\n@@bash cmd=rm -rf build');
check('the session stops in needs-approval', await untilState(id2, 'needs-approval'),
  `state=${await stateOf(id2)}`);
await page.waitForSelector('[data-testid="approve-allow"]', { timeout: 10000 });
const askText = await page.locator('[data-testid="approve-allow"]').locator('xpath=ancestor::*[contains(@class,"approval")][1]').innerText().catch(() => '');
check('the approval card names the command', askText.includes('rm -rf build'), askText.slice(0, 120));
check('the sidebar puts it under needs action', await t('group-needs-action').isVisible());
const badge = await page.title();
check('the tab title carries a badge', /\(\d+\)/.test(badge), badge);
await shot('21-approval');

await t('approve-deny').click();
check('denying lets the session carry on to a result',
  await untilState(id2, 'ready-for-review') || await untilState(id2, 'errored'),
  `state=${await stateOf(id2)}`);
const audit2 = (await call('session.history', { id: id2 })).approvals;
check('the denial is written to the audit trail',
  audit2.some((a) => a.decision === 'deny' && a.decidedBy === 'user'),
  JSON.stringify(audit2.map((a) => [a.tool, a.decision, a.decidedBy])));

/* ------------------------------------------------------------------ */
section('Allowing for the session covers that command, not the shell');

const id3 = await newSession('Twice.\n@@bash cmd=rm -rf tmp-a');
check('it asks the first time', await untilState(id3, 'needs-approval'));
await page.waitForSelector('[data-testid="approve-session"]');
check('the button says the grant is for this command',
  (await t('approve-session').innerText()).toLowerCase().includes('command'),
  await t('approve-session').innerText());
await t('approve-session').click();
check('the approved command runs', await untilState(id3, 'ready-for-review', 25000),
  `state=${await stateOf(id3)}`);

// The same command again must not ask.
await t('composer-input').fill('@@bash cmd=rm -rf tmp-a');
await t('composer-send').click();
check('the same command is not asked about again',
  await untilState(id3, 'ready-for-review', 25000), `state=${await stateOf(id3)}`);
const afterSame = (await call('session.history', { id: id3 })).approvals;
check('it was recorded as allowed by the grant',
  afterSame.length === 2 && afterSame.every((a) => a.decision === 'allow'),
  JSON.stringify(afterSame.map((a) => [a.decision, a.rule])));

// A different command must ask again: approving one command is not approving
// the shell.
await t('composer-input').fill('@@bash cmd=rm -rf tmp-b');
await t('composer-send').click();
check('a different command asks again', await untilState(id3, 'needs-approval', 25000),
  `state=${await stateOf(id3)}`);
await shot('22-grant-scope');
await page.waitForSelector('[data-testid="approve-deny"]');
await t('approve-deny').click();
await wait(800);

/* ------------------------------------------------------------------ */
section('Slash and @ menus');

await page.locator(`[data-testid="session-row-${id1}"]`).click();
await page.waitForSelector('[data-testid="composer-input"]');
await t('composer-input').click();
await t('composer-input').fill('/');
await page.waitForSelector('[data-testid="menu-slash"]', { timeout: 5000 });
const slashItems = await page.locator('[data-testid="menu-slash"] [data-testid^="menu-item-"]').allInnerTexts();
check('the slash menu lists the discovered command',
  slashItems.join(' ').includes('standup'), slashItems.join(' | '));
check('the slash menu lists the discovered skill',
  slashItems.join(' ').includes('deploy-check'), slashItems.join(' | '));
await shot('23-slash-menu');
await page.keyboard.press('Escape');

await t('composer-input').fill('@');
await page.waitForSelector('[data-testid="menu-at"]', { timeout: 5000 });
const atItems = await page.locator('[data-testid="menu-at"] [data-testid^="menu-item-"]').allInnerTexts();
check('the @ menu lists files from the worktree',
  atItems.some((x) => x.includes('README') || x.includes('.ts')), atItems.slice(0, 5).join(' | '));
await shot('24-at-menu');
await page.keyboard.press('Escape');

/* ------------------------------------------------------------------ */
section('Close and reopen keeps the work');

await page.locator(`[data-testid="session-row-${id1}"]`).click();
await t('session-close').click();
check('closing archives the session', await untilState(id1, 'archived'), `state=${await stateOf(id1)}`);
await t('toggle-archived').click();
await wait(400);
await page.locator(`[data-testid="session-row-${id1}"]`).click();
await page.waitForSelector('[data-testid="session-reopen"]');
await t('session-reopen').click();
await wait(1500);
const reopened = (await call('session.list', { includeArchived: true })).sessions
  .find((s) => s.id === id1);
check('reopening restores it to a usable state',
  ['ready-for-review', 'running', 'starting'].includes(reopened.state), `state=${reopened.state}`);
check('it keeps the same branch', reopened.branch === s1.branch, reopened.branch);
const diff2 = await call('session.diff', { id: id1 });
check('the work it had done is still there',
  diff2.files.some((f) => f.path === 'src/hello.ts'), JSON.stringify(diff2.files));
await shot('25-reopened');

/* ------------------------------------------------------------------ */
section('Three sessions at once stay apart');

const all = (await call('session.list', {})).sessions.filter((s) => s.state !== 'archived');
const worktrees = new Set(all.map((s) => s.worktreePath));
const branches = new Set(all.map((s) => s.branch));
check('every live session has a distinct worktree', worktrees.size === all.length,
  `${worktrees.size} worktrees for ${all.length} sessions`);
check('every live session has a distinct branch', branches.size === all.length,
  `${branches.size} branches for ${all.length} sessions`);
check('the sidebar shows them all', (await page.locator('[data-testid^="session-row-"]').count()) >= all.length);
await shot('26-many-sessions');

await browser.close();
await closeRpc();
process.exit(summary() ? 0 : 1);
