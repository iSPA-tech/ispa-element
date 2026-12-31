import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

// The policy that the documentation site sends with these pages (its next.config.mjs), so that the tests here meet it too.
export const policy =
  "default-src 'self'; connect-src 'none'; form-action 'none'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'self'"

export default defineConfig({
  plugins: [vue(), react(), tailwindcss()],
  build: { rollupOptions: { input: ['vue.html', 'react.html', 'blade.html'] }, modulePreload: { polyfill: false } },
  preview: { headers: { 'Content-Security-Policy': policy } },
})
