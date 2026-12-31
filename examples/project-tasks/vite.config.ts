import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

/** Everything comes from the own origin and nothing is sent anywhere. A host should send the same headers. */
const headers = {
  'Content-Security-Policy': "default-src 'self'; connect-src 'none'; base-uri 'none'; form-action 'none'; object-src 'none'; frame-ancestors 'self'",
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
}

export default defineConfig({ plugins: [react(), tailwindcss()], preview: { headers } })
