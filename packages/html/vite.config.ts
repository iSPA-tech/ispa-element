import path from 'node:path'
import { defineConfig } from 'vitest/config'

// Two files with everything inside: a module, and one for a plain `<script defer>`.
export default defineConfig({
  build: {
    lib: { entry: path.resolve(import.meta.dirname, 'src/index.ts'), formats: ['es', 'iife'], name: 'IspaElementHtml', fileName: (format) => (format === 'es' ? 'element.js' : 'element.iife.js') },
    rollupOptions: { output: { minify: true } },
    target: ['chrome114', 'firefox128', 'safari17'],
  },
  test: { name: 'html', environment: 'jsdom', include: ['test/**/*.test.ts'], setupFiles: ['test/setup.ts'] },
})
