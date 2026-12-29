import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// The same screen inside an app with a router. It is a page of its own, so the normal build has no router in it.
export default defineConfig({
  root: 'routed',
  plugins: [react(), tailwindcss()],
  server: { fs: { allow: ['..'] } },
})
