import { BUTTON_DEPTH, BUTTON_DISABLED, BUTTON_LOOK, BUTTON_LOOK_OFF, BUTTON_PRESS, BUTTON_SIZE } from './button.ts'
import type { Recipe, RecipeStyle } from './types.ts'

// Each look holds its own ring and movement: a ring colour and a
// width, or a transition and its duration, have to sit in one class to be compiled.
const BASE = 'inset-ring shadow-none transition-all duration-150'
const on = (look: string): RecipeStyle => ({ parts: { button: `${BASE} ${look}` } })
const off = (look: string): RecipeStyle => on(`${look} ${BUTTON_DISABLED}`)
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
      default: on(`${BUTTON_LOOK.neutral} ${BUTTON_PRESS}`),
      primary: on(`${BUTTON_LOOK.primary} ${BUTTON_PRESS} ${BUTTON_DEPTH}`),
      ghost: on(`${BUTTON_LOOK.ghost} ${BUTTON_PRESS}`),
      text: on(BUTTON_LOOK.text),
      link: on(BUTTON_LOOK.link),
      'default-off': off(BUTTON_LOOK_OFF.neutral),
      // A disabled filled button has the one grey look.
      'primary-off': off(BUTTON_LOOK_OFF.neutral),
      'ghost-off': off(BUTTON_LOOK_OFF.ghost),
      'text-off': off(BUTTON_LOOK_OFF.text),
      'link-off': off(BUTTON_LOOK_OFF.link),
    },
    size: {
      xs: { parts: { button: BUTTON_SIZE.xs } },
      sm: { parts: { button: BUTTON_SIZE.sm } },
      base: { parts: { button: BUTTON_SIZE.base } },
      md: { parts: { button: BUTTON_SIZE.md } },
      lg: { parts: { button: BUTTON_SIZE.lg } },
    },
    state: {
      idle: icon('scale-100 opacity-100', 'scale-50 opacity-0', 'hidden'),
      copied: icon('scale-50 opacity-0', 'scale-100 opacity-100', 'hidden'),
      failed: icon('scale-100 opacity-0', 'scale-50 opacity-0', 'block'),
    },
  },
  defaults: { look: 'default', size: 'sm', state: 'idle' },
}
