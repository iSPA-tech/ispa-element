import type { Recipe } from './types.ts'

export const ratingSummaryRecipe: Recipe = {
  block: 'ispa-rating-summary',
  root: 'grid min-w-60 content-start gap-4 text-ink',
  parts: {
    head: { base: 'flex flex-wrap items-center gap-x-4 gap-y-1' },
    average: { base: 'm-0 text-4xl font-semibold tabular-nums', reset: 'text' },
    side: { base: 'grid gap-1' },
    count: { base: 'm-0 text-sm text-ink-muted', reset: 'text' },
    // The read-only stars, for adapters without `rate`; the Vue component draws them with it.
    stars: { base: 'inline-flex items-center gap-2 rounded-sm leading-none' },
    star: { base: 'relative inline-block size-[1em] text-border-strong' },
    'star-back': { base: 'absolute inset-0 size-[1em]' },
    'star-fill': { base: 'absolute inset-y-0 left-0 overflow-hidden text-amber-600 dark:text-amber-400' },
    'star-front': { base: 'block size-[1em] max-w-none' },
    rows: { base: 'm-0 grid list-none gap-1 p-0', reset: 'text' },
    item: { base: '', reset: 'text' },
    row: { base: 'grid w-full grid-cols-[4.5rem_minmax(0,1fr)_3rem] items-center gap-3 rounded-md px-1 py-0.5 text-start text-sm text-ink-muted', reset: 'button' },
    label: { base: 'inline-flex items-center gap-1' },
    check: { base: 'size-3.5 shrink-0' },
    track: { base: 'block h-2 overflow-hidden rounded-full bg-track' },
    fill: { base: 'block h-full -translate-x-[calc((1-var(--pct))*100%)] rtl:translate-x-[calc((1-var(--pct))*100%)] rounded-full bg-amber-600 dark:bg-amber-400 expressive:transition-transform expressive:duration-slower expressive:ease-smooth' },
    'row-count': { base: 'text-end tabular-nums' },
    empty: { base: 'm-0 text-sm text-ink-muted', reset: 'text' },
  },
  variants: {},
  defaults: {},
  flags: {
    filterable: {
      parts: { row: 'cursor-pointer hover:bg-surface-hover aria-pressed:hover:bg-primary-soft aria-pressed:bg-primary-soft aria-pressed:text-primary-ink aria-pressed:font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus' },
    },
  },
}
