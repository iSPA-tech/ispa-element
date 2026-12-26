import type { Recipe } from './types.ts'

// The track is as high as a button of the same size: each option is the control height less the track padding on both sides.
export const segmentedRecipe: Recipe = {
  block: 'ispa-segmented',
  root: 'relative inline-flex max-w-full overflow-x-auto rounded-md bg-surface-sunken inset-ring inset-ring-border',
  parts: {
    indicator: {
      base: 'pointer-events-none absolute left-0 w-(--w) origin-left translate-x-(--x) scale-x-(--sx) rounded-sm bg-surface shadow-xs data-ready:transition-[translate,scale] duration-base ease-selection motion-reduce:transition-none',
    },
    option: {
      base: 'relative inline-flex shrink-0 cursor-pointer items-center justify-center rounded-sm font-medium whitespace-nowrap text-ink-muted transition-colors duration-base ease-standard motion-reduce:transition-none hover:text-ink aria-checked:text-ink aria-disabled:cursor-not-allowed aria-disabled:opacity-50 aria-disabled:hover:text-ink-muted',
      reset: 'button',
    },
    // Plain HTML: an option is a label with a native radio that only a screen reader sees.
    input: { base: 'sr-only', reset: 'input' },
  },
  variants: {
    size: {
      xs: { root: 'p-0.5', parts: { indicator: 'inset-y-0.5', option: 'h-[calc(var(--control-h-xs)-4px)] px-2 text-xs' } },
      sm: { root: 'p-0.5', parts: { indicator: 'inset-y-0.5', option: 'h-[calc(var(--control-h-sm)-4px)] px-2.5 text-xs' } },
      base: { root: 'p-1', parts: { indicator: 'inset-y-1', option: 'h-[calc(var(--control-h)-8px)] px-3 text-sm' } },
      md: { root: 'p-1', parts: { indicator: 'inset-y-1', option: 'h-[calc(var(--control-h-md)-8px)] px-3 text-sm' } },
      lg: { root: 'p-1', parts: { indicator: 'inset-y-1', option: 'h-[calc(var(--control-h-lg)-8px)] px-3.5 text-base' } },
    },
  },
  defaults: { size: 'base' },
  // Without the script there is no indicator, and the chosen option carries its look.
  states: [
    { part: 'option', selector: ':has(> :checked)', styles: { '': 'text-ink' } },
    { selector: ':not(:has(> .ispa-segmented__indicator)) > .ispa-segmented__option:has(> :checked)', styles: { '': 'bg-surface shadow-xs' } },
    { part: 'option', selector: ':has(> :focus-visible)', styles: { '': 'outline-2 outline-offset-2 outline-focus' } },
    { part: 'option', selector: ':has(> :disabled)', styles: { '': 'cursor-not-allowed opacity-50 hover:text-ink-muted' } },
  ],
}
