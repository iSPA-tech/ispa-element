import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

const patterns = fileURLToPath(new URL('../../agent-skills/shared/patterns', import.meta.url))

export default defineConfig({
  plugins: [vue(), react(), tailwindcss()],
  // The pattern files live outside this folder; their imports resolve to the packages installed here.
  resolve: { dedupe: ['vue', 'react', 'react-dom', '@ispa-tech/element-vue', '@ispa-tech/element-react'] },
  server: { port: 4462, strictPort: true, fs: { allow: ['.', patterns] } },
  build: { rollupOptions: { input: ['vue.html', 'react.html'] } },
})
