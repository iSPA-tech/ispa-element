import { GLASS, PANEL_POP } from './panel.ts'
import type { Recipe, RecipeStyle } from './types.ts'

// `ok`, `cancel`, `spinner` and the trigger are React only: in Vue the two buttons are `i-button`s. Each look holds its own ring and
// movement: a ring colour and a width, or a transition and its duration, have to sit in one class to be compiled.
const BUTTON = { base: 'inline-flex items-center justify-center gap-1.5 rounded-md px-2 py-1 text-xs font-normal', reset: 'button' as const }
const BASE = 'inset-ring shadow-none transition-all duration-150'
const PRESS = 'expressive:active:scale-[.97] expressive:active:duration-120 expressive:hover:-translate-y-px'
const OFF = 'pointer-events-none select-none opacity-40 cursor-not-allowed!'
const BUSY = 'select-none opacity-40 cursor-not-allowed!'
const PRIMARY = 'bg-primary text-on-primary inset-ring-transparent'
const DANGER = 'bg-danger text-white inset-ring-transparent'
const NEUTRAL_OFF = 'bg-surface text-ink-faint inset-ring-border'
const ok = (icon: string, look: string): RecipeStyle => ({ parts: { icon, ok: `${BASE} ${look}` } })
const cancel = (look: string): RecipeStyle => ({ parts: { cancel: `${BASE} ${look}` } })

/** The block is the floating panel. */
export const popconfirmRecipe: Recipe = {
  block: 'ispa-popconfirm',
  root: `fixed top-0 left-0 z-(--z-tip) w-max max-w-[min(20rem,calc(100vw-1rem))] animate-fade-in rounded-lg bg-surface p-3 text-sm text-ink shadow-md inset-ring inset-ring-border outline-none ${PANEL_POP} ${GLASS}`,
  parts: {
    trigger: { base: 'contents' },
    body: { base: 'flex items-start gap-2' },
    icon: { base: 'mt-0.5 block size-4 shrink-0' },
    text: { base: 'min-w-0 flex-1 wrap-break-word' },
    title: { base: 'font-medium' },
    description: { base: 'mt-1 text-ink-muted' },
    actions: { base: 'mt-3 flex justify-end gap-2' },
    cancel: BUTTON,
    ok: BUTTON,
    spinner: { base: 'block h-3 w-3 rounded-full border-2 border-solid border-current border-r-transparent animate-spin motion-reduce:animate-none' },
  },
  variants: {
    ok: {
      primary: ok('text-warning-mark', `${PRIMARY} hover:bg-primary-hover ${PRESS} depth:shadow-soft depth:hover:shadow-lift`),
      danger: ok('text-danger-mark', `${DANGER} hover:bg-danger-hover ${PRESS}`),
      // A disabled filled button has the one grey look; a busy one keeps its colour.
      'primary-off': ok('text-warning-mark', `${NEUTRAL_OFF} ${OFF}`),
      'danger-off': ok('text-danger-mark', `${DANGER} ${OFF}`),
      'primary-busy': ok('text-warning-mark', `${PRIMARY} ${BUSY}`),
      'danger-busy': ok('text-danger-mark', `${DANGER} ${BUSY}`),
    },
    cancel: {
      ready: cancel(`bg-surface text-ink inset-ring-border-strong hover:bg-surface-hover ${PRESS}`),
      waiting: cancel(`${NEUTRAL_OFF} ${OFF}`),
    },
  },
  defaults: { ok: 'primary', cancel: 'ready' },
}
