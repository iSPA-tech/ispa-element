import type { Recipe, RecipeStyle } from './types.ts'

/** Colours that Vue's table mixes itself: a header a little darker than the page, and a sorted one darker still. */
export const TABLE_HEADER = 'bg-[color-mix(in_srgb,var(--color-ink)_2%,var(--color-surface))]'
export const TABLE_HEADER_SORTED = 'bg-[color-mix(in_srgb,var(--color-ink)_6%,var(--color-surface))]'
export const TABLE_LINE = 'border-[#f0f0f0] dark:border-border'
export const TABLE_PADDING = { large: 'p-4', middle: 'px-2 py-3', small: 'p-2' } as const

const size = (name: keyof typeof TABLE_PADDING): RecipeStyle => ({ parts: { head: TABLE_PADDING[name], cell: TABLE_PADDING[name] } })

/** The block is the box that scrolls sideways when the table does not fit. A cell's side line is only drawn between two headers. */
export const tableRecipe: Recipe = {
  block: 'ispa-table',
  root: 'relative max-w-full overflow-x-auto rounded-t-[10px] bg-surface text-sm/[1.5714285714285714] text-ink/88',
  parts: {
    table: { base: 'w-full border-separate border-spacing-0 text-start', reset: 'table' },
    caption: { base: 'sr-only' },
    head: {
      base:
        `relative border-b text-start font-semibold break-words text-ink/88 first:rounded-ss-[10px] last:rounded-se-[10px] ${TABLE_HEADER} ${TABLE_LINE} ` +
        'before:absolute before:end-0 before:top-1/2 before:h-[1.6em] before:w-px before:-translate-y-1/2 before:bg-[#f0f0f0] last:before:hidden dark:before:bg-border',
      reset: 'cell',
    },
    // The button covers the whole header cell.
    sort: { base: 'flex w-full cursor-pointer items-center justify-between text-start after:absolute after:inset-0 hover:after:bg-ink/4 focus-visible:outline-offset-4', reset: 'button' },
    'sort-text': { base: 'relative z-[1] min-w-0 flex-1' },
    sorter: { base: 'ms-1 inline-flex flex-col items-center text-ink/30' },
    'sorter-up': { base: 'size-3' },
    'sorter-down': { base: '-mt-[0.3em] size-3' },
    row: { base: '' },
    cell: { base: `border-b break-words transition-colors duration-fast motion-reduce:transition-none ${TABLE_LINE}`, reset: 'cell' },
    empty: { base: 'text-center text-ink-faint' },
  },
  variants: { size: { large: size('large'), middle: size('middle'), small: size('small') } },
  defaults: { size: 'large' },
  flags: {
    sorted: { parts: { head: `${TABLE_HEADER_SORTED} before:hidden`, cell: TABLE_HEADER } },
    center: { parts: { head: 'text-center', cell: 'text-center' } },
    end: { parts: { head: 'text-end', cell: 'text-end' } },
    // The column with the boxes that choose a row.
    choice: { parts: { head: 'w-[55px] text-center before:hidden', cell: 'text-center' } },
    clip: { parts: { head: 'truncate', cell: 'truncate' } },
    'sticky-head': { parts: { head: 'sticky top-0 z-[3]' } },
  },
  states: [
    { part: 'row', selector: ':hover > *', styles: { '': 'bg-[color-mix(in_srgb,var(--color-ink)_2%,var(--color-surface))]' } },
    { part: 'row', selector: '[aria-selected="true"] > *', styles: { '': 'bg-primary-soft' } },
    { part: 'row', selector: '[aria-selected="true"]:hover > *', styles: { '': 'bg-[color-mix(in_srgb,var(--color-primary)_14%,var(--color-surface))]' } },
    { part: 'head', selector: '[aria-sort="ascending"] [class*="__sorter-up"]', styles: { '': 'text-primary' } },
    { part: 'head', selector: '[aria-sort="descending"] [class*="__sorter-down"]', styles: { '': 'text-primary' } },
  ],
}
