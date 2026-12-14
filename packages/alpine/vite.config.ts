import path from 'node:path'
import { defineConfig } from 'vitest/config'
import type { Plugin } from 'vite'
import { ALL_CLASSES } from './src/classes.ts'

const src = path.resolve(import.meta.dirname, 'src')

// The ESM entry is compiled by tsc (see the build script). Vite adds the file for sites that load Alpine as a
// static script: one IIFE with the core package inside, and `classes.txt` with the classes the plugin adds from
// JavaScript. Alpine itself is never bundled: the IIFE uses the page's `window.Alpine`.
/** Emits `classes.txt` next to the bundle, one class name per line. */
const classesFile: Plugin = {
  name: 'ispa-element-alpine-classes',
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: 'classes.txt', source: `${ALL_CLASSES.join('\n')}\n` })
  },
}

export default defineConfig({
  plugins: [classesFile],
  build: {
    emptyOutDir: false,
    lib: { entry: path.resolve(src, 'iife.ts'), formats: ['iife'], name: 'IspaAlpineBundle', fileName: () => 'element-alpine.iife.js' },
    sourcemap: true,
  },
  test: { name: 'alpine', environment: 'jsdom', include: ['test/**/*.test.ts'] },
})
