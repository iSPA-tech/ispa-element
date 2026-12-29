import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: { name: 'contracts', testTimeout: 90_000, environment: 'node', include: ['test/**/*.test.ts'] },
})
