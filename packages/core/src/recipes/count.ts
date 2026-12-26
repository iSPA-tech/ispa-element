import type { Recipe } from './types.ts'

// The transition sits with the duration, because it reads the variable that the duration utility sets.
const roll = (duration: string) => ({ parts: { strip: `transition-[translate] ease-smooth motion-reduce:transition-none ${duration}` } })

export const countRecipe: Recipe = {
  block: 'ispa-count',
  // A `span` that keeps the line height around it, whatever a page gives every `span`.
  root: 'leading-[inherit]',
  parts: {
    value: { base: 'tabular-nums' },
    still: { base: 'whitespace-pre' },
    column: { base: 'h-[1lh] overflow-clip' },
    strip: { base: 'flex flex-col translate-y-[calc(var(--d)*-1lh)]' },
    cell: { base: 'h-[1lh]' },
    final: { base: 'sr-only' },
    // Only with a shortened number: the full one, shown while the count has the focus.
    exact: { base: 'pointer-events-none absolute bottom-full left-0 z-(--z-tip) mb-1 hidden w-max rounded-md bg-ink px-2 py-1 text-xs font-medium text-surface shadow-md' },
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
  flags: {
    odometer: { parts: { value: 'inline-flex' } },
    shortened: 'relative rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus',
  },
  nested: [{ parent: ':focus', part: 'exact', apply: 'block', utility: '[:focus>&]:block' }],
}
