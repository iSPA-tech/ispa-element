import type { Recipe } from './types.ts'

// A bordered cell is 16px by 24px (middle 12px by 24px, small 8px by 16px); a plain item has 16px (12px, 8px) under it.
const size = (cell: string, gap: string) => ({ parts: { head: cell, cell, item: gap } })

export const descriptionsRecipe: Recipe = {
  block: 'ispa-descriptions',
  root: 'overflow-x-auto text-sm text-ink',
  parts: {
    table: { base: 'w-full', reset: 'table' },
    row: { base: '' },
    // With borders: a header cell and a value cell. Without: one cell with the pair in it.
    head: { base: 'border-e border-border bg-surface-sunken text-start font-normal text-ink', reset: 'cell' },
    cell: { base: 'border-e border-border break-words last:border-e-0', reset: 'cell' },
    item: { base: 'align-top', reset: 'cell' },
    pair: { base: 'flex' },
    label: { base: "shrink-0 text-ink after:relative after:ms-0.5 after:me-2 after:content-[':']" },
    value: { base: 'min-w-0 flex-1 break-words' },
  },
  variants: {
    frame: {
      plain: { parts: { table: 'table-fixed' } },
      bordered: { root: 'rounded-lg border border-border', parts: { table: 'border-collapse', row: 'border-b border-border last:border-b-0' } },
    },
    size: { default: size('px-6 py-4', 'pb-4'), middle: size('px-6 py-3', 'pb-3'), small: size('px-4 py-2', 'pb-2') },
  },
  defaults: { frame: 'plain', size: 'default' },
}
