import type { Recipe, RecipeStyle } from './types.ts'

// The button utilities as `button` draws them. The block is the button. A ring colour and a width, or a transition and its
// duration, have to sit in one class to be compiled, so each look holds its own.
const BASE = 'inset-ring shadow-none transition-all duration-150'
const PRESS = 'expressive:active:scale-[.97] expressive:active:duration-120 expressive:hover:-translate-y-px'
const look = (classes: string): RecipeStyle => ({ parts: { button: `${BASE} ${classes}` } })

export const toggleButtonRecipe: Recipe = {
  block: 'ispa-toggle-button',
  root: '',
  parts: {
    // `button`, `look` and `size` are React only: in Vue the button is an `i-button`.
    button: { base: 'inline-flex items-center justify-center gap-1.5 font-normal rounded-md', reset: 'button' },
    icon: { base: 'relative grid size-4 place-items-center' },
    glyph: { base: 'size-4 fill-transparent' },
    burst: { base: 'pointer-events-none absolute top-1/2 left-1/2 -mt-0.5 -ml-0.5 size-1 rounded-full bg-current opacity-0' },
    label: { base: '' },
    count: { base: 'min-w-[3ch] text-start tabular-nums' },
  },
  variants: {
    look: {
      default: look(`bg-surface text-ink inset-ring-border-strong hover:bg-surface-hover ${PRESS}`),
      off: look('bg-surface text-ink-faint inset-ring-border pointer-events-none select-none opacity-40 cursor-not-allowed!'),
    },
    size: {
      xs: { parts: { button: 'px-2 py-1 text-xs' } },
      sm: { parts: { button: 'px-2.5 py-1.5 text-xs' } },
      base: { parts: { button: 'h-8 px-3 text-sm' } },
      md: { parts: { button: 'px-3 py-2 text-sm' } },
      lg: { parts: { button: 'px-3.5 py-2.5 text-sm' } },
    },
    // The colour of the pressed state.
    tone: { danger: 'aria-pressed:text-danger-ink', primary: 'aria-pressed:text-primary-ink' },
  },
  defaults: { look: 'default', size: 'sm', tone: 'danger' },
  // A save is in flight.
  flags: { busy: 'cursor-progress opacity-70' },
  nested: [
    { parent: '[aria-pressed="true"]', part: 'glyph', apply: 'fill-current', utility: 'group-aria-pressed:fill-current', deep: true },
    { parent: '[data-burst="true"]', part: 'glyph', apply: 'expressive:motion-safe:animate-toggle-pop', utility: 'expressive:motion-safe:group-data-[burst=true]:animate-toggle-pop', deep: true },
    { parent: '[data-burst="true"]', part: 'burst', apply: 'expressive:motion-safe:animate-toggle-burst', utility: 'expressive:motion-safe:group-data-[burst=true]:animate-toggle-burst', deep: true },
  ],
  states: [
    { selector: '[aria-busy="true"]', styles: { '': 'cursor-progress opacity-70' } },
    { selector: ':disabled', styles: { '': 'bg-surface text-ink-faint inset-ring inset-ring-border pointer-events-none select-none opacity-40 hover:bg-surface' } },
  ],
}
