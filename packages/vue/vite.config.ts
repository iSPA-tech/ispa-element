import vue from '@vitejs/plugin-vue'
import path from 'node:path'
import dts from 'vite-plugin-dts'
import { defineConfig } from 'vitest/config'
import { classesPlugin } from './scripts/classes-plugin.ts'

const src = path.resolve(import.meta.dirname, 'src')
// Peers and the core package stay external: consumers resolve them (core is a dependency, never bundled).
const external = [/^vue($|\/)/, /^vue-router($|\/)/, /^apexcharts($|\/)/, /^@jamescoyle\/vue-icon($|\/)/, /^@ispa-tech\/element-core($|\/)/]

export default defineConfig({
  plugins: [vue(), dts({ include: ['src/**/*.ts', 'src/**/*.vue', 'vue-icon.d.ts'], tsconfigPath: './tsconfig.json', entryRoot: 'src' }), classesPlugin(src)],
  build: {
    lib: { entry: { index: path.resolve(src, 'index.ts'), 'antd-theme': path.resolve(src, 'antd-theme.ts'), resolver: path.resolve(src, 'resolver.ts') }, formats: ['es'], fileName: (_format, name) => `${name}.js` },
    rollupOptions: { external },
    sourcemap: true,
  },
  test: { name: 'vue', environment: 'jsdom', include: ['test/**/*.test.ts'] },
})
