import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import { svelte } from '@sveltejs/vite-plugin-svelte'
import vue from '@vitejs/plugin-vue'
import { defineConfig, type Plugin } from 'vite'

// The rendered Blade pages (public/blade/<id>/<name>.html, written by packages/blade/bin/render-examples.php) load
// `/src/blade-page.ts`, which only the dev server can serve. For a static build this plugin makes that entry a build
// input and rewrites the copied pages to point at the built script and stylesheet (hashed names), so any static server
// can host `dist` and the `theme`, `motion`, `look` and `dir` query parameters keep working. Dev and the gate are untouched.
const devEntry = '/src/blade-page.ts'

function bladeEntry(): Plugin {
  let tags = ''
  let outDir = ''
  return {
    name: 'blade-page-entry',
    apply: 'build',
    config(config) {
      const input = { main: path.resolve(import.meta.dirname, 'index.html'), react: path.resolve(import.meta.dirname, 'react.html'), html: path.resolve(import.meta.dirname, 'html.html'), svelte: path.resolve(import.meta.dirname, 'svelte.html'), 'blade-page': path.resolve(import.meta.dirname, 'src/blade-page.ts') }
      return { build: { rollupOptions: { input: { ...(typeof config.build?.rollupOptions?.input === 'object' ? config.build.rollupOptions.input : {}), ...input } } } }
    },
    generateBundle(_options, bundle) {
      const chunk = Object.values(bundle).find((item) => item.type === 'chunk' && item.isEntry && item.facadeModuleId?.endsWith('src/blade-page.ts'))
      if (!chunk || chunk.type !== 'chunk') throw new Error('blade-page entry chunk not found')
      // The stylesheet may sit on a chunk the entry imports (the one shared with the main entry), so follow the imports.
      const css = new Set<string>()
      const seen = new Set<string>()
      const visit = (fileName: string) => {
        const item = bundle[fileName]
        if (!item || item.type !== 'chunk' || seen.has(fileName)) return
        seen.add(fileName)
        for (const file of (item.viteMetadata as { importedCss?: Set<string> } | undefined)?.importedCss ?? []) css.add(file)
        item.imports.forEach(visit)
      }
      visit(chunk.fileName)
      tags = [...[...css].map((file) => `<link rel="stylesheet" crossorigin href="/${file}" />`), `<script type="module" crossorigin src="/${chunk.fileName}"></script>`].join('\n    ')
    },
    writeBundle(options) {
      outDir = options.dir ?? ''
    },
    closeBundle() {
      const root = path.join(outDir, 'blade')
      if (!tags || !existsSync(root)) return
      const walk = (dir: string): string[] =>
        readdirSync(dir).flatMap((entry) => {
          const full = path.join(dir, entry)
          return statSync(full).isDirectory() ? walk(full) : full.endsWith('.html') ? [full] : []
        })
      const needle = `<script type="module" src="${devEntry}"></script>`
      for (const file of walk(root)) {
        const html = readFileSync(file, 'utf8')
        if (html.includes(needle)) writeFileSync(file, html.replace(needle, tags))
      }
    },
  }
}

export default defineConfig({ plugins: [vue(), svelte(), tailwindcss(), bladeEntry()] })
