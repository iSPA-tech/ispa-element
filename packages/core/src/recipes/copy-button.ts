import type { Recipe, RecipeStyle } from './types.ts'

// The button utilities a copy button needs, as `button` draws them. Each look holds its own ring and movement: a ring colour and a
// width, or a transition and its duration, have to sit in one class to be compiled.
const BASE = 'inset-ring shadow-none transition-all duration-150'
const PRESS = 'expressive:active:scale-[.97] expressive:active:duration-120 expressive:hover:-translate-y-px'
const on = (look: string): RecipeStyle => ({ parts: { button: `${BASE} ${look}` } })
const off = (look: string): RecipeStyle => on(`${look} pointer-events-none select-none opacity-40 cursor-not-allowed!`)
const NEUTRAL_OFF = 'bg-surface text-ink-faint inset-ring-border'
const icon = (copy: string, check: string, cross: string): RecipeStyle => ({ parts: { 'copy-icon': copy, 'check-icon': check, 'cross-icon': cross } })

export const copyButtonRecipe: Recipe = {
  block: 'ispa-copy-button',
  root: 'inline-flex',
  parts: {
    // `button`, `look` and `size` are React only: in Vue the button is an `i-button`.
    button: { base: 'inline-flex items-center justify-center gap-1.5 font-normal rounded-md', reset: 'button' },
    icon: { base: 'relative grid size-4 place-items-center' },
    'copy-icon': { base: 'absolute size-4 expressive:transition-[scale,opacity] expressive:duration-fast expressive:ease-spring' },
    'check-icon': { base: 'absolute size-4 expressive:transition-[scale,opacity] expressive:duration-fast expressive:ease-spring' },
    'cross-icon': { base: 'absolute size-4 text-danger-ink' },
    live: { base: 'sr-only' },
  },
  variants: {
    look: {
      default: on(`bg-surface text-ink inset-ring-border-strong hover:bg-surface-hover ${PRESS}`),
      primary: on(`bg-primary text-on-primary hover:bg-primary-hover inset-ring-transparent ${PRESS} depth:shadow-soft depth:hover:shadow-lift`),
      ghost: on(`bg-transparent text-ink-muted hover:bg-surface-sunken hover:text-ink inset-ring-transparent ${PRESS}`),
      text: on('bg-transparent text-ink hover:bg-surface-sunken inset-ring-transparent'),
      link: on('bg-transparent text-primary-ink hover:text-primary inset-ring-transparent'),
      'default-off': off(NEUTRAL_OFF),
      // A disabled filled button has the one grey look.
      'primary-off': off(NEUTRAL_OFF),
      'ghost-off': off('bg-transparent text-ink-muted inset-ring-transparent'),
      'text-off': off('bg-transparent text-ink-faint inset-ring-transparent'),
      'link-off': off('bg-transparent text-ink-faint inset-ring-transparent'),
    },
    size: {
      xs: { parts: { button: 'px-2 py-1 text-xs' } },
      sm: { parts: { button: 'px-2.5 py-1.5 text-xs' } },
      base: { parts: { button: 'h-8 px-3 text-sm' } },
      md: { parts: { button: 'px-3 py-2 text-sm' } },
      lg: { parts: { button: 'px-3.5 py-2.5 text-sm' } },
    },
    state: {
      idle: icon('scale-100 opacity-100', 'scale-50 opacity-0', 'hidden'),
      copied: icon('scale-50 opacity-0', 'scale-100 opacity-100', 'hidden'),
      failed: icon('scale-100 opacity-0', 'scale-50 opacity-0', 'block'),
    },
  },
  defaults: { look: 'default', size: 'sm', state: 'idle' },
}
