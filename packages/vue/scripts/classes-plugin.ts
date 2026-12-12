import { readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import type { Plugin } from 'vite'

/** Static class attribute strings from SFC sources: sorted, unique. Used by consumers as a Tailwind `@source`. */
export function extractClasses(sources: string[]): string[] {
  const found = new Set<string>()
  for (const src of sources) {
    for (const m of src.matchAll(/(?<![:\w-])class\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) {
      const value = (m[1] ?? m[2] ?? '').trim().replace(/\s+/g, ' ')
      if (value) found.add(value)
    }
  }
  return [...found].sort()
}

function vueFiles(dir: string): string[] {
  try {
    return readdirSync(dir, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.vue')).map((f) => path.join(dir, f))
  } catch {
    return []
  }
}

/** Emits `classes.txt` next to the bundle, one class string per line. */
export function classesPlugin(srcDir: string): Plugin {
  return {
    name: 'ispa-element-classes',
    generateBundle() {
      const lines = extractClasses(vueFiles(srcDir).map((f) => readFileSync(f, 'utf8')))
      this.emitFile({ type: 'asset', fileName: 'classes.txt', source: lines.length ? `${lines.join('\n')}\n` : '' })
    },
  }
}
