import vue from '@vitejs/plugin-vue'
import type { Plugin } from 'vite'
import path from 'node:path'
import dts from 'vite-plugin-dts'
import { defineConfig } from 'vitest/config'
import { classesPlugin } from './scripts/classes-plugin.ts'

const src = path.resolve(import.meta.dirname, 'src')
// The looks that components read from the core as data. The core stays external, so classes.txt is where a consumer's Tailwind finds them.
const recipes = path.resolve(import.meta.dirname, '../core/src/recipes')
// Peers and the core package stay external: consumers resolve them (core is a dependency, never bundled).
const external = [/^vue($|\/)/, /^vue-router($|\/)/, /^apexcharts($|\/)/, /^dayjs($|\/)/, /^@ispa-tech\/element-core($|\/)/]

// The package is ESM. Only the resolver also ships as CommonJS, because a vite.config.js in a project without
// "type": "module" is loaded with require. Every other CommonJS file of that build is dropped.
const resolverOnlyCjs: Plugin = {
  name: 'resolver-only-cjs',
  generateBundle(options, bundle) {
    if (options.format !== 'cjs') return
    for (const file of Object.keys(bundle)) if (!/^resolver[.-]/.test(file)) delete bundle[file]
  },
}

export default defineConfig({
  plugins: [resolverOnlyCjs, vue(), dts({ include: ['src/**/*.ts', 'src/**/*.vue'], tsconfigPath: './tsconfig.json', entryRoot: 'src' }), classesPlugin(src, recipes)],
  build: {
    lib: { entry: { index: path.resolve(src, 'index.ts'), resolver: path.resolve(src, 'resolver.ts'), 'locale/en': path.resolve(src, 'locale/en.ts'), 'locale/vi': path.resolve(src, 'locale/vi.ts') }, formats: ['es', 'cjs'], fileName: (format, name) => `${name}.${format === 'cjs' ? 'cjs' : 'js'}` },
    rollupOptions: { external, output: { exports: 'named' } },
    sourcemap: true,
  },
  test: { name: 'vue', environment: 'jsdom', include: ['test/**/*.test.ts'] },
})
