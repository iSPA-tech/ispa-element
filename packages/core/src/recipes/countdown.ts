import type { Recipe } from './types.ts'

const BOX = 'min-w-14 overflow-hidden rounded-lg bg-surface-sunken px-2 font-semibold tabular-nums text-ink inset-ring inset-ring-border'

export const countdownRecipe: Recipe = {
  block: 'ispa-countdown',
  root: '',
  parts: {
    frame: { base: 'relative' },
    boxes: { base: 'flex flex-wrap gap-2 data-[ended=true]:invisible' },
    unit: { base: 'flex flex-col items-center gap-1' },
    value: { base: '' },
    number: { base: 'expressive:animate-count' },
    digit: { base: 'relative inline-block expressive:animate-flip' },
    'unit-label': { base: 'text-xs text-ink-muted' },
    ended: { base: 'absolute inset-0 flex items-center text-lg font-semibold text-ink', reset: 'text' },
    summary: { base: 'sr-only' },
    date: { base: 'mt-2 text-sm text-ink-muted', reset: 'text' },
  },
  variants: {
    look: {
      default: { parts: { value: `grid h-14 place-items-center text-2xl ${BOX}` } },
      flip: { parts: { value: `relative flex h-16 items-center justify-center text-3xl before:absolute before:inset-x-0 before:top-1/2 before:h-px before:bg-border ${BOX}` } },
    },
  },
  defaults: { look: 'default' },
}
