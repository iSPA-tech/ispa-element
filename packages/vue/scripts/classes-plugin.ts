import { Scanner } from '@tailwindcss/oxide'
import type { Plugin } from 'vite'

/**
 * Tailwind candidates found in the folders (`**\/*.{vue,ts}`), sorted and unique. Uses Tailwind's own scanner, so it
 * sees exactly what a consumer's Tailwind would: static class attributes, `:class` bindings and class maps in script.
 */
export function extractClasses(...dirs: string[]): string[] {
  const scanner = new Scanner({ sources: dirs.map((base) => ({ base, pattern: '**/*.{vue,ts}', negated: false })) })
  return [...new Set(scanner.scan())].sort()
}

/** Emits `classes.txt` next to the bundle, one candidate per line. */
export function classesPlugin(...srcDirs: string[]): Plugin {
  return {
    name: 'ispa-element-classes',
    generateBundle() {
      const lines = extractClasses(...srcDirs)
      this.emitFile({ type: 'asset', fileName: 'classes.txt', source: lines.length ? `${lines.join('\n')}\n` : '' })
    },
  }
}
