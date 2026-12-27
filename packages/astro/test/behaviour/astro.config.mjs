import path from 'node:path'
import { defineConfig } from 'astro/config'

// Pages for packages/gate/src/behaviour.spec.ts, built the way a site builds them and served by the docs app as static files.
export default defineConfig({
  base: '/astro-behaviour',
  outDir: path.resolve(import.meta.dirname, '../../../../apps/docs/public/astro-behaviour'),
  build: { format: 'file' },
})
