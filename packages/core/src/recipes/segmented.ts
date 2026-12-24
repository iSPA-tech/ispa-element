import type { Recipe } from './types.ts'

// The track padding plus the option height give the height: 28px sm and 36px md, as a button of the same size.
export const segmentedRecipe: Recipe = {
  block: 'ispa-segmented',
  root: 'relative inline-flex max-w-full overflow-x-auto rounded-lg bg-surface-sunken inset-ring inset-ring-border',
  parts: {
    indicator: {
      base: 'pointer-events-none absolute left-0 w-(--w) origin-left translate-x-(--x) scale-x-(--sx) rounded-md bg-surface shadow-xs data-ready:transition-[translate,scale] duration-base ease-selection motion-reduce:transition-none',
    },
    option: {
      base: 'relative inline-flex shrink-0 cursor-pointer items-center justify-center rounded-md font-medium whitespace-nowrap text-ink-muted transition-colors duration-base ease-standard motion-reduce:transition-none hover:text-ink aria-checked:text-ink aria-disabled:cursor-not-allowed aria-disabled:opacity-50 aria-disabled:hover:text-ink-muted',
      reset: 'button',
    },
  },
  variants: {
    size: {
      sm: { root: 'p-0.5', parts: { indicator: 'inset-y-0.5', option: 'h-6 px-2.5 text-xs' } },
      md: { root: 'p-1', parts: { indicator: 'inset-y-1', option: 'h-7 px-3 text-sm' } },
    },
  },
  defaults: { size: 'md' },
}
