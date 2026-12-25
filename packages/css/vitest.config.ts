import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: { name: 'css', environment: 'node', include: ['test/**/*.test.ts'] },
})
