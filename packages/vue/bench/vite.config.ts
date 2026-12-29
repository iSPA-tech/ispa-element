import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vitest/config'

// Measurements, not tests: they only run by hand, see form-submit.bench.test.ts.
export default defineConfig({
  plugins: [vue()],
  test: { environment: 'jsdom', include: ['bench/*.bench.test.ts'], testTimeout: 600_000 },
})
