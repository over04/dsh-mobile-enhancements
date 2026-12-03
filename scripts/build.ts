import { build, type BuildOptions } from 'esbuild'

const common: BuildOptions = {
  bundle: true,
  target: 'es2022',
  legalComments: 'none',
  banner: { js: '// Generated from src by npm run build. Do not edit.' },
}
await Promise.all([
  build({ ...common, entryPoints: ['src/index.ts'], outfile: 'lib/index.js', platform: 'node', format: 'esm' }),
  build({ ...common, entryPoints: ['src/client.ts'], outfile: 'lib/client.js', platform: 'browser', format: 'iife' }),
])
