import { defineConfig } from 'vitest/config'

// The gate is run by Playwright (`pnpm gate`), not Vitest: keep Vitest from picking up gate.spec.ts.
export default defineConfig({ test: { name: 'gate', include: ['test/**/*.test.ts'], passWithNoTests: true } })
