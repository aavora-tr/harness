/**
 * One session runs here, in its own process, so a crash takes down one
 * session and not the daemon (ADR-003). Speaks newline-delimited JSON with
 * the daemon over stdin and stdout; nothing else is written to stdout.
 */
import { RunnerCore } from './runner-core.js';
import { NdjsonParser, encode, type FromRunner, type ToRunner } from './runner-protocol.js';

const send = (m: FromRunner): void => { process.stdout.write(encode(m)); };
const core = new RunnerCore(send);

const parser = new NdjsonParser();
process.stdin.setEncoding('utf8');
process.stdin.on('data', (c: string) => parser.push(c, (v) => core.handle(v as ToRunner)));
process.stdin.on('end', () => process.exit(0));

process.on('uncaughtException', (e) => {
  send({ t: 'fatal', message: `uncaught: ${e.message}` });
  process.exit(1);
});
