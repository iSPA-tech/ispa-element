import type { Recipe } from './types.ts'

export const statStripRecipe: Recipe = {
  block: 'ispa-stat-strip',
  root: 'grid overflow-hidden rounded-xl border border-border bg-surface',
  parts: {},
  variants: {
    cols: {
      'cols-2': 'grid-cols-2',
      'cols-3': 'grid-cols-1 sm:grid-cols-3',
      'cols-4': 'grid-cols-2 lg:grid-cols-4',
      'cols-5': 'grid-cols-2 sm:grid-cols-3 xl:grid-cols-5',
      'cols-6': 'grid-cols-2 sm:grid-cols-3 xl:grid-cols-6',
    },
  },
  defaults: { cols: 'cols-6' },
}
