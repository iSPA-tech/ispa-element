import type { Recipe } from '@ispa-tech/element-core'

/** What stands around the components of a block. It is compiled like their recipes, because the page of a store has no Tailwind. */
export const storeRecipe: Recipe = {
  block: 'ispa-store',
  root: 'text-ink',
  parts: {
    /** A heading of the block, in the font of the theme. */
    title: { base: 'm-0 mb-4 text-ink' },
    /** The title of a box in the block. */
    heading: { base: 'm-0 text-lg leading-normal font-semibold wrap-break-word text-ink', reset: 'text' },
    stack: { base: 'flex flex-col gap-4' },
    row: { base: 'flex flex-wrap items-center gap-3' },
    /** Content that keeps its side in a block with centered text. */
    start: { base: 'text-start' },
    /** For a component that puts its parts at the start of a row or a column. */
    middle: { base: 'items-center justify-center' },
    /** The boxes of a countdown come with the script: the page keeps their height free. */
    timer: { base: 'flex min-h-26' },
    /** As many columns as fit, one on a phone. */
    grid: { base: 'grid grid-cols-[repeat(auto-fit,minmax(min(100%,15rem),1fr))] gap-4' },
    /** Numbers beside each other: two in a row on a phone. */
    figures: { base: 'grid grid-cols-[repeat(auto-fit,minmax(min(100%,9rem),1fr))] gap-6' },
    quote: { base: 'm-0 flex h-full flex-col gap-3' },
    words: { base: 'm-0 flex-1 border-0 p-0 text-base text-ink' },
    name: { base: 'font-medium text-ink' },
    tags: { base: 'm-0 flex list-none flex-wrap gap-y-2 p-0' },
    /** A link around something that has a look of its own. */
    plain: { base: 'rounded-sm no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus' },
    code: { base: 'rounded-md border border-dashed border-border-strong bg-surface-sunken px-4 py-1.5 font-mono text-base font-semibold tracking-wide text-ink' },
    /** What follows the content of the block. */
    below: { base: 'mt-4' },
    /** A field that takes the rest of a row, and goes above the button when the row is narrow. */
    grow: { base: 'min-w-0 flex-1 basis-60' },
    note: { base: 'm-0 text-sm text-ink-muted', reset: 'text' },
    link: { base: 'text-primary-ink underline underline-offset-2 hover:no-underline' },
    image: { base: 'block h-auto w-full rounded-lg object-cover' },
    /** Text of the merchant, in the look of the theme. */
    rte: { base: 'min-w-0' },
    /** A button leaves its margin to the page, and some themes give one to every button. */
    button: { base: 'm-0' },
  },
  variants: {},
  defaults: {},
  states: [
    { selector: ' > :first-child', part: 'rte', styles: { '': 'mt-0' } },
    { selector: ' > :last-child', part: 'rte', styles: { '': 'mb-0' } },
    { selector: ' > li', part: 'tags', styles: { '': 'm-0' } },
  ],
  flags: { center: { root: 'text-center', parts: { row: 'justify-center', timer: 'justify-center', figures: 'justify-items-center' } } },
}
