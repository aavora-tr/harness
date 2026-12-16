import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { startServer } from './server.js';
import { harnessHome } from './paths.js';

const here = dirname(fileURLToPath(import.meta.url));

async function main(): Promise<void> {
  const app = createApp();
  app.start();

  const webRoot = process.env.HARNESS_WEB_ROOT ?? resolve(here, '..', '..', 'web', 'dist');
  const port = process.env.HARNESS_PORT ? Number(process.env.HARNESS_PORT) : 0;

  const server = await startServer(app.daemon, app.handlers, { port, webRoot });

  // The URL carries the token, so the client needs nothing else.
  process.stdout.write(`\nHarness daemon is running.\n  open ${server.url}\n  state ${harnessHome()}\n\n`);

  const stop = async (signal: string): Promise<void> => {
    app.daemon.log.info({ signal }, 'shutting down');
    await server.close();
    app.shutdown();
    process.exit(0);
  };
  process.on('SIGINT', () => { void stop('SIGINT'); });
  process.on('SIGTERM', () => { void stop('SIGTERM'); });
}

void main().catch((e: unknown) => {
  process.stderr.write(`daemon failed to start: ${(e as Error).stack ?? String(e)}\n`);
  process.exit(1);
});
