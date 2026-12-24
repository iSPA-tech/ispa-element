import { svelte } from '@sveltejs/vite-plugin-svelte'
import { defineConfig } from 'vitest/config'

// Svelte is for the tests: its components write the markup that the Liquid is compared with.
export default defineConfig({ plugins: [svelte()], test: { name: 'shopify', environment: 'node', include: ['test/**/*.test.ts'] } })
