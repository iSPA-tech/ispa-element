import type { Recipe } from './types.ts'

/** The number of lines is the custom property `--lines` on the body. */
export const readMoreRecipe: Recipe = {
  block: 'ispa-read-more',
  root: '',
  parts: {
    body: { base: 'overflow-hidden' },
    row: { base: 'data-[measured=false]:min-h-9' },
    toggle: {
      base: '-ms-1 inline-flex min-h-9 items-center rounded px-1 text-sm font-medium text-primary-ink underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus',
      reset: 'button',
    },
  },
  variants: {
    state: {
      collapsed: { parts: { body: 'line-clamp-[var(--lines)]' } },
      expanded: { parts: { body: 'line-clamp-none' } },
    },
  },
  defaults: { state: 'collapsed' },
}
