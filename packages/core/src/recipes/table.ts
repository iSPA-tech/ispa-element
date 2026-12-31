import type { Recipe, RecipeStyle } from './types.ts'
import { TABLE_BOX, TABLE_BOX_FOLD, TABLE_BOX_STACK, TABLE_FOLD, TABLE_FOLD_COLUMN, TABLE_PAD, TABLE_STACK } from './table-fit.ts'

/** The colours Vue's table draws itself: a sunken header, and a sorted one a step darker. */
export const TABLE_HEADER = 'bg-surface-sunken'
export const TABLE_HEADER_SORTED = 'bg-[color-mix(in_srgb,var(--color-ink)_6%,var(--color-surface-sunken))]'
export const TABLE_LINE = 'border-border'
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
        'before:absolute before:end-0 before:top-1/2 before:h-[1.6em] before:w-px before:-translate-y-1/2 before:bg-border last:before:hidden',
      reset: 'cell',
    },
    // The button covers the whole header cell.
    sort: { base: 'flex w-full cursor-pointer items-center justify-between text-start after:absolute after:inset-0 hover:after:bg-ink/4 focus-visible:outline-offset-4', reset: 'button' },
    'sort-text': { base: 'relative z-[1] min-w-0 flex-1' },
    sorter: { base: 'ms-1 inline-flex flex-col items-center text-ink/45' },
    'sorter-up': { base: 'size-3' },
    'sorter-down': { base: '-mt-[0.3em] size-3' },
    row: { base: '' },
    cell: { base: `border-b break-words tabular-nums transition-colors duration-fast motion-reduce:transition-none ${TABLE_LINE}`, reset: 'cell' },
    empty: { base: 'text-center text-ink-faint' },
    // Only a table that fits its box has classes on these.
    columns: { base: '' },
    thead: { base: '' },
    'head-row': { base: '' },
    tbody: { base: '' },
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
    // A table that fits its box. An element takes one flag of `stack` and one of `fold`.
    'fit-large': `${TABLE_BOX} ${TABLE_PAD.large} [--ispa-table-inset:0px]`,
    'fit-middle': `${TABLE_BOX} ${TABLE_PAD.middle} [--ispa-table-inset:0px]`,
    'fit-choice': '[--ispa-table-inset:55px]',
    ...Object.fromEntries(Object.entries(TABLE_BOX_FOLD).map(([size, name]) => [`folds-${size}`, name])),
    ...Object.fromEntries(Object.entries(TABLE_BOX_STACK).map(([size, name]) => [`stacks-${size}`, name])),
    fold: { parts: { table: TABLE_FOLD.table, columns: TABLE_FOLD.columns, thead: TABLE_FOLD.part, tbody: TABLE_FOLD.part, 'head-row': TABLE_FOLD.part, row: TABLE_FOLD.row, head: TABLE_FOLD.head, cell: TABLE_FOLD.cell } },
    'fold-full': { parts: { cell: TABLE_FOLD['cell-full'] } },
    ...Object.fromEntries(
      Object.entries(TABLE_FOLD_COLUMN).flatMap(([size, column]) => [
        [`fold-${size}`, { parts: { head: column.head, cell: column.cell } }],
        [`fold-${size}-label`, { parts: { head: column['head-sort'], cell: column['cell-label'] } }],
      ]),
    ),
    stack: { parts: { table: TABLE_STACK.table, columns: TABLE_STACK.columns, thead: TABLE_STACK.thead, tbody: TABLE_STACK.tbody, 'head-row': TABLE_STACK['head-row'], row: TABLE_STACK.row, head: TABLE_STACK.head, cell: TABLE_STACK.cell } },
    'stack-quiet': { parts: { thead: TABLE_STACK['thead-quiet'] } },
    'stack-sort': { parts: { head: TABLE_STACK['head-sort'] } },
    'stack-label': { parts: { cell: TABLE_STACK['cell-label'] } },
    'stack-choice': { parts: { head: `${TABLE_STACK['head-choice']} table-stacked:w-[55px]`, cell: `${TABLE_STACK['cell-start']} table-stacked:start-0 table-stacked:w-[55px]` } },
    'stack-full': { parts: { cell: TABLE_STACK['cell-full'] } },
  },
  states: [
    { part: 'row', selector: ':hover > *', styles: { '': 'bg-[color-mix(in_srgb,var(--color-ink)_2%,var(--color-surface))]' } },
    { part: 'row', selector: '[aria-selected="true"] > *', styles: { '': 'bg-primary-soft' } },
    { part: 'row', selector: '[aria-selected="true"]:hover > *', styles: { '': 'bg-[color-mix(in_srgb,var(--color-primary)_14%,var(--color-surface))]' } },
    { part: 'head', selector: '[aria-sort="ascending"] [class*="__sorter-up"]', styles: { '': 'text-primary-mark' } },
    { part: 'head', selector: '[aria-sort="descending"] [class*="__sorter-down"]', styles: { '': 'text-primary-mark' } },
  ],
}
