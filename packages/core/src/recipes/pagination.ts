import type { Recipe, RecipeStyle } from './types.ts'

export const PAGE_BOX =
  'inline-flex shrink-0 items-center justify-center rounded-md px-1 text-sm leading-none transition-colors duration-fast ease-standard motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus'
export const PAGE_SIZE = { base: 'h-(--control-h) min-w-8', xs: 'h-6 min-w-6 pointer-coarse:h-8 pointer-coarse:min-w-8' } as const
const size = (name: keyof typeof PAGE_SIZE): RecipeStyle => ({ parts: { item: PAGE_SIZE[name] } })

/** The block is the `nav`; an item is a link or a button, for a page, a step or a jump. The current one has `aria-current="page"`. */
export const paginationRecipe: Recipe = {
  block: 'ispa-pagination',
  root: 'text-sm text-ink',
  parts: {
    list: { base: 'relative m-0 flex list-none flex-wrap items-center gap-2 p-0' },
    entry: { base: 'm-0 p-0' },
    item: { base: `${PAGE_BOX} cursor-pointer text-ink no-underline hover:bg-surface-hover`, reset: 'button' },
    icon: { base: 'size-3' },
    gap: { base: 'inline-flex items-center justify-center text-ink-faint' },
    total: { base: 'm-0 p-0' },
  },
  variants: { size: { base: size('base'), xs: size('xs') } },
  defaults: { size: 'base' },
  states: [
    // The page size list and the page field of `xs` are as high as the buttons on a touch device. Only for the compiled CSS.
    { selector: '--xs :is(.ispa-select, .ispa-input)', styles: { '': 'pointer-coarse:min-h-8' } },
    { part: 'item', selector: '[aria-current="page"]', styles: { '': 'bg-surface text-primary-ink inset-ring inset-ring-primary-mark hover:bg-surface' } },
    { part: 'item', selector: ':is(:disabled, [aria-disabled="true"])', styles: { '': 'cursor-not-allowed bg-transparent text-ink-faint hover:bg-transparent' } },
  ],
}
