import type { Recipe } from './types.ts'

export const statisticRecipe: Recipe = {
  block: 'ispa-statistic',
  root: '',
  parts: {
    title: { base: 'mb-1 text-sm text-ink-muted' },
    value: { base: 'flex flex-wrap items-baseline gap-x-1 text-2xl font-semibold text-ink tabular-nums' },
    prefix: { base: '' },
    // A value that is not a number.
    text: { base: '' },
    suffix: { base: 'text-base font-medium' },
  },
  variants: {},
  defaults: {},
}
