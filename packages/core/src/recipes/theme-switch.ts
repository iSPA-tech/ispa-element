import type { Recipe } from './types.ts'

const ROUND = 'cursor-pointer place-items-center rounded-full transition-colors duration-fast ease-standard focus-visible:outline-2 focus-visible:outline-focus motion-reduce:transition-none'

/** The block is the group of options, or the one button of `toggle`. */
export const themeSwitchRecipe: Recipe = {
  block: 'ispa-theme-switch',
  root: '',
  reset: 'button',
  parts: {
    option: {
      base:
        `grid size-7 pointer-coarse:size-9 text-ink-muted hover:text-ink aria-checked:bg-surface aria-checked:text-primary-ink aria-checked:shadow-sm focus-visible:outline-offset-1 ${ROUND} ` +
        // Without its colours the chosen one would look like the others.
        'forced-colors:aria-checked:forced-color-adjust-none forced-colors:aria-checked:bg-[Highlight] forced-colors:aria-checked:text-[HighlightText]',
      reset: 'button',
    },
    icon: { base: 'block' },
  },
  variants: {
    variant: {
      segmented: { root: 'inline-flex h-9 pointer-coarse:h-11 items-center rounded-full bg-surface-sunken p-1 inset-ring inset-ring-border', parts: { icon: 'size-4' } },
      toggle: { root: `grid size-9 pointer-coarse:size-11 border border-border bg-surface text-ink hover:bg-surface-hover focus-visible:outline-offset-2 ${ROUND}`, parts: { icon: 'size-5' } },
    },
  },
  defaults: { variant: 'segmented' },
}
