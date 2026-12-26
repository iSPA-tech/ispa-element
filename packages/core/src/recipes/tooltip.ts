import { PANEL_POP } from './panel.ts'
import type { Recipe } from './types.ts'

/** The block is the floating hint. */
export const tooltipRecipe: Recipe = {
  block: 'ispa-tooltip',
  root: `fixed top-0 left-0 z-(--z-tip) w-max max-w-[min(20rem,calc(100vw-1rem))] animate-fade-in rounded-md bg-ink px-2 py-1 text-xs font-medium wrap-break-word text-surface shadow-md ${PANEL_POP}`,
  parts: {
    // React only: the element around the trigger. It takes a box of its own only to stand in for a disabled control.
    trigger: { base: 'contents' },
    stand: { base: 'inline-flex cursor-not-allowed' },
  },
  variants: {},
  defaults: {},
}
