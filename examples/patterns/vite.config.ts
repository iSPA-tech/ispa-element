import { readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import vue from '@vitejs/plugin-vue'
import { defineConfig, type Plugin } from 'vite'
// @ts-expect-error a plain script without types
import { catalog } from './build/catalog.mjs'

const patterns = fileURLToPath(new URL('../../agent-skills/shared/patterns', import.meta.url))

const blade = readdirSync(new URL('./public-blade', import.meta.url), { withFileTypes: true }).map((e) => `public-blade/${e.name}`)

const patternsJson: Plugin = {
  name: 'patterns-json',
  apply: 'build',
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: 'patterns.json', source: `${JSON.stringify(catalog(), null, 1)}\n` })
  },
}

export default defineConfig({
  plugins: [vue(), react(), tailwindcss(), patternsJson],
  // The pattern files live outside this folder; their imports resolve to the packages installed here.
  resolve: { dedupe: ['vue', 'react', 'react-dom', '@ispa-tech/element-vue', '@ispa-tech/element-react'] },
  server: { port: 4462, strictPort: true, fs: { allow: ['.', patterns] } },
  build: { rollupOptions: { input: ['vue.html', 'react.html', ...blade] } },
})
