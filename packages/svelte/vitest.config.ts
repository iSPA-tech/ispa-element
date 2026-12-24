import { svelte } from '@sveltejs/vite-plugin-svelte'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [svelte()],
  // A test that names jsdom as its environment runs the components as a browser does.
  resolve: process.env.VITEST ? { conditions: ['browser'] } : undefined,
  test: { name: 'svelte', environment: 'node', include: ['test/**/*.test.ts'] },
})
