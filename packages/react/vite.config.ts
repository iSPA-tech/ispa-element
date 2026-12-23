import path from 'node:path'
import dts from 'vite-plugin-dts'
import { defineConfig } from 'vitest/config'

const src = path.resolve(import.meta.dirname, 'src')

export default defineConfig({
  plugins: [dts({ include: ['src/**/*.ts', 'src/**/*.tsx'], tsconfigPath: './tsconfig.json', entryRoot: 'src' })],
  build: {
    lib: { entry: path.resolve(src, 'index.ts'), formats: ['es'], fileName: 'index' },
    rollupOptions: { external: [/^react($|\/)/, /^react-dom($|\/)/, /^@ispa-tech\/element-core($|\/)/] },
    sourcemap: true,
  },
  test: { name: 'react', environment: 'jsdom', include: ['test/**/*.test.tsx'] },
})
