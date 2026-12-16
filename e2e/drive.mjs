// Drives the real Harness web client in a real browser.
import { createRequire } from 'node:module';
const require_ = createRequire(import.meta.url);
// Playwright and its matching Chromium are preinstalled in this image.
const { chromium } = require_(process.env.PLAYWRIGHT_PATH ?? '/opt/node-tools/node_modules/playwright');
import { readFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const HOME = process.env.HARNESS_HOME;
const SHOTS = process.env.SHOTS ?? join(process.env.HARNESS_HOME ?? tmpdir(), 'shots');
mkdirSync(SHOTS, { recursive: true });

const info = JSON.parse(readFileSync(join(HOME, 'daemon.json'), 'utf8'));
const URL = `http://127.0.0.1:${info.port}/?token=${info.token}`;

export async function open() {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  page.on('console', (m) => { if (m.type() === 'error') console.log('  [console error]', m.text()); });
  page.on('pageerror', (e) => console.log('  [page error]', e.message));
  await page.goto(URL, { waitUntil: 'networkidle' });
  return { browser, page, shot: async (name) => {
    await page.screenshot({ path: join(SHOTS, `${name}.png`), fullPage: false });
    console.log(`  shot: ${name}.png`);
  } };
}
