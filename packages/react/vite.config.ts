import path from 'node:path'
import dts from 'vite-plugin-dts'
import { defineConfig } from 'vitest/config'

const src = path.resolve(import.meta.dirname, 'src')

export default defineConfig({
  plugins: [dts({ include: ['src/**/*.ts', 'src/**/*.tsx'], tsconfigPath: './tsconfig.json', entryRoot: 'src' })],
  build: {
    lib: { entry: path.resolve(src, 'index.ts'), formats: ['es'], fileName: 'index' },
    // One file for each module: `'use client'` stays on those that need the browser, and a server component gets the others as they are.
    rollupOptions: {
      // It says that the directive may be lost when files are joined. They are not.
      onwarn: (warning, warn) => warning.code !== 'MODULE_LEVEL_DIRECTIVE' && warn(warning),
      output: { preserveModules: true, preserveModulesRoot: src, entryFileNames: '[name].js' },
      external: [/^react($|\/)/, /^react-dom($|\/)/, /^@ispa-tech\/element-core($|\/)/],
    },
    sourcemap: true,
  },
  test: { name: 'react', environment: 'jsdom', include: ['test/**/*.test.tsx'] },
})
