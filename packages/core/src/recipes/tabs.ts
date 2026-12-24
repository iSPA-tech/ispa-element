import type { Recipe, RecipeStyle } from './types.ts'

const line = (size: string): RecipeStyle => ({ parts: { tab: size } })

/** The bar with its tabs, and the panels. `indicator` is the line that slides to the chosen tab, only in the expressive layer (`sliding`). */
export const tabsRecipe: Recipe = {
  block: 'ispa-tabs',
  root: 'min-w-0',
  parts: {
    list: { base: 'relative mb-4 flex overflow-x-auto border-b border-border' },
    tab: {
      base: 'relative inline-flex shrink-0 cursor-pointer items-center whitespace-nowrap transition-colors duration-fast ease-standard motion-reduce:transition-none',
      reset: 'button',
    },
    indicator: {
      base:
        'pointer-events-none absolute bottom-0 left-0 h-0.5 w-(--w) origin-left translate-x-(--x) scale-x-(--sx) bg-primary duration-base ease-selection data-ready:transition-[translate,scale]',
    },
    panel: { base: 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus' },
  },
  variants: {
    type: {
      line: {
        parts: {
          list: 'gap-8',
          tab:
            'text-ink after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-transparent hover:text-primary-ink ' +
            'aria-selected:text-primary-ink aria-selected:after:bg-primary',
        },
      },
      card: {
        parts: {
          list: 'gap-0.5',
          tab:
            'rounded-t-lg border border-border bg-surface-sunken px-4 py-2 text-sm text-ink hover:text-primary-ink ' +
            'aria-selected:border-b-surface aria-selected:bg-surface aria-selected:text-primary-ink',
        },
      },
    },
    // Of a line of tabs. A card has one size: ask for `false` there.
    size: { xs: line('py-2 text-sm'), base: line('py-3 text-sm'), lg: line('py-4 text-base') },
  },
  defaults: { type: 'line', size: 'base' },
  flags: { sliding: { parts: { tab: 'aria-selected:after:bg-transparent' } } },
  states: [{ part: 'tab', selector: ':is([aria-disabled="true"], :disabled)', styles: { '': 'cursor-not-allowed text-ink-faint hover:text-ink-faint' } }],
}
