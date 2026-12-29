// The tests of plain HTML and of Alpine as they are, with the recorder in front. Used by registry-verify.mjs.
import path from 'node:path'
import { defineConfig } from 'vitest/config'

const root = path.resolve(import.meta.dirname, '../..')
const recorder = path.join(import.meta.dirname, 'record-events.ts')
export default defineConfig({
  root,
  test: {
    projects: ['html', 'alpine'].map((name) => ({ extends: path.join(root, 'packages', name, 'vite.config.ts'), root: path.join(root, 'packages', name), test: { name, setupFiles: [recorder] } })),
  },
})
