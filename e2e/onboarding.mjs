import { open } from './drive.mjs';
import { check, section, summary, wait } from './lib.mjs';
import { call, closeRpc } from './rpc.mjs';
import { mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';

const DEMO_REPO = process.env.DEMO_REPO;
const SCRATCH = process.env.SCRATCH ?? process.env.HARNESS_HOME ?? tmpdir();
// A folder that exists but holds no repository, so the "not a git repository"
// branch is exercised rather than the "no such folder" one.
const NOT_A_REPO = `${SCRATCH}/plain-folder`;
rmSync(NOT_A_REPO, { recursive: true, force: true });
mkdirSync(NOT_A_REPO, { recursive: true });
const oncallEnabledOnDaemon = async () => (await call('daemon.status')).oncallEnabled === true;
const { browser, page, shot } = await open();
const t = (id) => page.locator(`[data-testid="${id}"]`);

section('Step 1 — Welcome');
await page.waitForSelector('[data-testid="onboarding"]');
check('onboarding opens on first run', await t('onboarding').isVisible());
check('welcome names what it never does',
  (await page.locator('body').innerText()).includes('ask means deny'));
await shot('02-welcome');
await t('onb-next').click();

section('Step 2 — Doctor');
await page.waitForSelector('[data-testid="doctor-list"]');
await page.waitForSelector('[data-testid="check-claude"]', { timeout: 15000 });
await wait(800);
const claudeStatus = await t('check-claude').getAttribute('data-status');
check('Claude Code check runs', claudeStatus !== null, `status=${claudeStatus}`);
const gitStatus = await t('check-git').getAttribute('data-status');
check('git check passes', gitStatus === 'pass', `status=${gitStatus}`);
const tmuxStatus = await t('check-tmux').getAttribute('data-status');
check('missing tmux is a warning, not a failure', tmuxStatus !== 'fail', `status=${tmuxStatus}`);
const nextDisabled = await t('onb-next').isDisabled();
check('Continue is enabled when no blocking check failed', !nextDisabled);
await shot('03-doctor');
await t('onb-next').click();

section('Step 3 — Model access');
await page.waitForSelector('[data-testid="auth-local"]');
check('local Claude login is offered', await t('auth-local').isVisible());
check('API key is offered too', await t('auth-key').isVisible());
await t('model-save').click();
await page.waitForSelector('[data-testid="model-result"]');
const modelMsg = await t('model-result').innerText();
check('choosing the local login is accepted', modelMsg.includes('already signed in'), modelMsg);
await shot('04-model');
await t('onb-next').click();

section('Step 4 — Projects');
await page.waitForSelector('[data-testid="project-path"]');
check('Continue is blocked with no project', await t('onb-next').isDisabled());
await t('project-path').fill(`${SCRATCH}/definitely-not-a-repo`);
await t('project-add').click();
await page.waitForSelector('[data-testid="project-error"]');
check('a folder that does not exist is rejected with a reason',
  (await t('project-error').innerText()).toLowerCase().includes('no such folder'),
  await t('project-error').innerText());
// A folder that exists but is not a repository must be rejected too, and differently.
await t('project-path').fill(NOT_A_REPO);
await t('project-add').click();
await page.waitForFunction(
  () => /not a git repository/i.test(
    document.querySelector('[data-testid="project-error"]')?.textContent ?? ''),
  undefined, { timeout: 5000 }).catch(() => {});
check('a non-repository is rejected with a reason',
  (await t('project-error').innerText()).includes('not a git repository'),
  await t('project-error').innerText());
await t('project-path').fill(DEMO_REPO);
await t('project-add').click();
await page.waitForSelector('[data-testid="project-demo-repo"]');
check('a real repository is added', await t('project-demo-repo').isVisible());
check('its default branch is shown',
  (await t('project-demo-repo').innerText()).includes('main'));
check('Continue unblocks once a project exists', !(await t('onb-next').isDisabled()));
await shot('05-projects');
await t('onb-next').click();

section('Step 5 — Connectors');
await page.waitForSelector('[data-testid="connectors"]');
const ids = ['betterstack', 'sentry', 'meticulous', 'github', 'aws', 'atlas'];
for (const id of ids) {
  check(`${id} card is shown`, await t(`connector-${id}`).isVisible());
}
// Put the three pollable ones on demo data; skip the rest.
for (const id of ['betterstack', 'sentry', 'meticulous']) {
  await t(`demo-${id}`).click();
  await page.waitForFunction(
    (i) => document.querySelector(`[data-testid="connector-${i}"]`)?.dataset.status === 'demo',
    id, { timeout: 10000 });
  check(`${id} switches to demo data`,
    (await t(`connector-${id}`).getAttribute('data-status')) === 'demo');
}
check('demo data is labelled as such',
  (await t('limitation-sentry').innerText()).includes('Nothing here came from a real account'));
await t('demo-github').click();
await wait(400);
await t('skip-aws').click();
await wait(300);
await t('skip-atlas').click();
await wait(300);
check('a connector can be skipped',
  (await t('connector-aws').getAttribute('data-status')) === 'skipped');
await shot('06-connectors');
await t('onb-next').click();

section('Step 6 — Review tools');
await page.waitForSelector('[data-testid="tool-review"]');
await wait(900);
check('sentry tools are listed', await t('toolgroup-sentry').isVisible());
const destructive = t('tool-mcp__sentry__delete_issue');
check('a destructive tool is tiered as destructive',
  (await destructive.getAttribute('data-risk')) === 'destructive');
check('a destructive tool cannot be changed in the interactive column',
  await page.locator('[data-testid="interactive-mcp__sentry__delete_issue"]').isDisabled());
const denyValue = await page.locator('[data-testid="oncall-mcp__sentry__delete_issue"]').inputValue();
check('a destructive tool defaults to deny on-call', denyValue === 'deny');
const writeOncall = await page.locator('[data-testid="oncall-mcp__sentry__update_issue"]').inputValue();
check('a write tool defaults to deny on-call', writeOncall === 'deny');
const readOncall = await page.locator('[data-testid="oncall-mcp__sentry__get_issue"]').inputValue();
check('a read tool defaults to allow on-call', readOncall === 'allow');
// Approve reads for every connected connector, which is what on-call needs.
for (const id of ['sentry', 'betterstack', 'meticulous', 'github']) {
  const btn = t(`approve-reads-${id}`);
  if (await btn.count() && !(await btn.isDisabled())) { await btn.click(); await wait(500); }
}
await shot('07-tools');
await t('onb-next').click();

section('Step 7 — On-call');
await page.waitForSelector('[data-testid="shadow-toggle"]');
check('shadow mode is on by default', await t('shadow-toggle').isChecked());
check('on-call is off by default', !(await t('oncall-toggle').isChecked()));
check('caps are shown', await t('cap-usd').isVisible());
await t('oncall-toggle').click();
check('the on-call toggle flips immediately, without waiting for the daemon',
  await t('oncall-toggle').isChecked());
// ...and the daemon really is the one holding that state.
await wait(600);
check('on-call is on in the daemon, not just the UI', await oncallEnabledOnDaemon());
await shot('08-oncall');
await t('onb-next').click();

section('Step 8 — Done');
await page.waitForSelector('[data-testid="onb-finish"]');
const doneText = await page.locator('.onb-inner').innerText();
check('the summary lists demo connectors', doneText.includes('Better Stack'));
check('the summary lists the model choice', doneText.includes('Claude account signed in'));
await shot('09-done');
await t('onb-finish').click();
await page.waitForSelector('[data-testid="nav-sessions"]', { timeout: 10000 });
check('finishing onboarding lands in the app', await t('nav-sessions').isVisible());
check('the daemon reports connected',
  (await t('conn-status').innerText()).includes('Connected'));
await shot('10-app-empty');

await browser.close();
await closeRpc();
process.exit(summary() ? 0 : 1);
