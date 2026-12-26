import { GLASS, PANEL_POP } from './panel.ts'
import type { Recipe } from './types.ts'

/** The block is the floating panel. Padding 12px, radius 8px, a 600 title 8px above the content, 177px wide at least. */
export const popoverRecipe: Recipe = {
  block: 'ispa-popover',
  root: `fixed top-0 left-0 z-(--z-tip) w-max max-w-[min(90vw,32rem)] animate-fade-in rounded-lg bg-surface p-3 text-sm text-ink shadow-md inset-ring inset-ring-border ${PANEL_POP} ${GLASS}`,
  parts: {
    // React only: the element around the trigger, which takes no part in the layout.
    trigger: { base: 'contents' },
    title: { base: 'mb-2 min-w-[177px] text-sm font-semibold text-ink' },
    content: { base: '' },
  },
  variants: {},
  defaults: {},
}
