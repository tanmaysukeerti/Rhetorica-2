import { build } from 'esbuild';

await build({
  entryPoints: ['server/app.ts'],
  outfile: 'server/generated/app.mjs',
  bundle: true,
  platform: 'node',
  target: 'node24',
  format: 'esm',
  packages: 'external',
});
