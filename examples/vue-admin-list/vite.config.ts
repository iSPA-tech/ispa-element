import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [vue(), tailwindcss()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
    // Without this, form rules fail in tests with "Schema is not a constructor": Node loads the CommonJS
    // default export of async-validator differently from a Vite build.
    server: { deps: { inline: [/@ispa-tech/] } },
  },
})
