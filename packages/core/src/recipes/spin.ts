import type { Recipe } from './types.ts'

/** A ring alone (`alone`), or a box around content with the ring over its centre (`around`). */
export const spinRecipe: Recipe = {
  block: 'ispa-spin',
  root: '',
  parts: {
    content: { base: '' },
    overlay: { base: 'absolute inset-0 flex flex-col items-center justify-center gap-2 text-primary-mark' },
    // motion-reduce: an endless turn never settles under the tokens clamp; the ring stands still there.
    indicator: { base: 'animate-spin rounded-full border-2 border-current border-r-transparent motion-reduce:animate-none' },
    // Over content, the ring and its text get a surface of their own, so the two texts do not collide.
    box: { base: 'flex flex-col items-center gap-2 rounded-lg bg-surface px-4 py-3 shadow-md inset-ring inset-ring-border' },
    tip: { base: 'text-sm text-ink-muted' },
    label: { base: 'sr-only' },
  },
  variants: {
    size: {
      small: { parts: { indicator: 'size-4' } },
      default: { parts: { indicator: 'size-5' } },
      large: { parts: { indicator: 'size-8' } },
    },
    layout: {
      alone: 'inline-flex flex-col items-center gap-2 align-middle text-primary-mark',
      around: 'relative',
    },
  },
  defaults: { size: 'default', layout: 'alone' },
  flags: {
    spinning: { parts: { content: 'opacity-50 transition-opacity duration-base select-none motion-reduce:transition-none' } },
  },
}
