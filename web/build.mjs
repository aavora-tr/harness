import * as esbuild from 'esbuild';
import { mkdirSync, copyFileSync, readdirSync } from 'node:fs';

mkdirSync('dist', { recursive: true });

const ctx = {
  entryPoints: ['src/main.tsx'],
  bundle: true,
  outfile: 'dist/app.js',
  format: 'esm',
  target: 'es2022',
  jsx: 'automatic',
  jsxImportSource: 'preact',
  minify: process.env.NODE_ENV === 'production',
  sourcemap: true,
  logLevel: 'info',
  loader: { '.css': 'css' },
};

if (process.argv.includes('--watch')) {
  const c = await esbuild.context(ctx);
  await c.watch();
} else {
  await esbuild.build(ctx);
}

await esbuild.build({
  entryPoints: ['src/styles.css'],
  bundle: true,
  outfile: 'dist/app.css',
  minify: process.env.NODE_ENV === 'production',
  logLevel: 'info',
});

for (const f of readdirSync('public')) copyFileSync(`public/${f}`, `dist/${f}`);
console.log('web built -> dist/');
