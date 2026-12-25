import type { Recipe } from './types.ts'

// The transition sits with the duration, because it reads the variable that the duration utility sets.
const roll = (duration: string) => ({ parts: { strip: `transition-[translate] ease-smooth motion-reduce:transition-none ${duration}` } })

export const countRecipe: Recipe = {
  block: 'ispa-count',
  // A `span` that keeps the line height around it, whatever a page gives every `span`.
  root: 'leading-[inherit]',
  parts: {
    value: { base: '' },
    still: { base: 'whitespace-pre' },
    column: { base: 'h-[1lh] overflow-clip' },
    strip: { base: 'flex flex-col translate-y-[calc(var(--d)*-1lh)]' },
    cell: { base: 'h-[1lh]' },
    final: { base: 'sr-only' },
  },
  variants: {
    duration: {
      instant: roll('duration-instant'),
      fast: roll('duration-fast'),
      base: roll('duration-base'),
      slow: roll('duration-slow'),
      slower: roll('duration-slower'),
      slowest: roll('duration-slowest'),
    },
  },
  defaults: { duration: 'base' },
  flags: { odometer: { parts: { value: 'inline-flex tabular-nums' } } },
}
