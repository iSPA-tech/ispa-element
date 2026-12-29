import { CONTROL_HEIGHT, FIELD_ADDON, FIELD_FILL, FIELD_MOVE, FIELD_PADDING, FIELD_RADIUS, FIELD_TEXT, FIELD_TONE, NATIVE_CONTROL_RESET } from './field.ts'
import type { Recipe, RecipeStyle } from './types.ts'

type Size = keyof typeof FIELD_RADIUS
const size = (name: Size): RecipeStyle => ({
  root: `${CONTROL_HEIGHT[name]} ${FIELD_TEXT[name]}`,
  parts: { field: `${FIELD_RADIUS[name]} ${FIELD_PADDING[name]}`, 'addon-before': FIELD_PADDING[name], 'addon-after': FIELD_PADDING[name] },
})
const tone = (name: string): RecipeStyle => ({ parts: { field: `inset-ring ${FIELD_TONE[name]}` } })
const ACTION = 'relative flex size-4 shrink-0 cursor-pointer items-center justify-center text-ink-faint before:absolute before:-inset-1 pointer-coarse:before:-inset-3.5 hover:text-ink-muted'

/** The block holds the box and what is attached to it; `field` is the box with the native `input` in it. */
export const inputRecipe: Recipe = {
  block: 'ispa-input',
  root: 'inline-flex min-w-0 items-stretch align-middle pointer-coarse:text-base',
  parts: {
    'addon-before': { base: `-mr-px rounded-l-md ${FIELD_ADDON}` },
    'addon-after': { base: `-ml-px rounded-r-md ${FIELD_ADDON}` },
    field: { base: `relative flex min-w-0 flex-1 items-center gap-1.5 ${FIELD_FILL} ${FIELD_MOVE}` },
    prefix: { base: 'flex shrink-0 items-center text-ink-muted' },
    suffix: { base: 'flex shrink-0 items-center text-ink-muted' },
    input: {
      base: `h-full min-w-0 flex-1 bg-transparent p-0 text-inherit outline-none placeholder:text-ink-faint disabled:cursor-not-allowed ${NATIVE_CONTROL_RESET}`,
      reset: 'input',
    },
    clear: { base: `${ACTION} rounded-full`, reset: 'button' },
    'clear-icon': { base: 'size-3.5' },
    count: { base: 'shrink-0 text-xs text-ink-faint tabular-nums' },
    visibility: {
      base: `${ACTION} rounded-sm focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus disabled:cursor-not-allowed`,
      reset: 'button',
    },
    'visibility-icon': { base: 'size-4' },
    search: {
      base:
        '-ml-px flex aspect-square h-full shrink-0 cursor-pointer items-center justify-center rounded-r-md bg-surface text-ink-muted inset-ring inset-ring-border-strong ' +
        'hover:text-primary-ink hover:inset-ring-ink-faint/60 disabled:cursor-not-allowed disabled:bg-surface-sunken disabled:text-ink-faint ' +
        'forced-colors:border forced-colors:border-[CanvasText] forced-colors:disabled:border-[GrayText] forced-colors:disabled:text-[GrayText]',
      reset: 'button',
    },
    'search-icon': { base: 'size-4' },
  },
  variants: {
    size: { xs: size('xs'), sm: size('sm'), base: size('base'), md: size('md'), lg: size('lg') },
    tone: { default: tone('default'), error: tone('error'), warning: tone('warning') },
  },
  defaults: { size: 'base', tone: 'default' },
  // The side that touches an addon is square, so the two read as one box.
  flags: { full: 'w-full', 'joined-start': { parts: { field: 'rounded-l-none' } }, 'joined-end': { parts: { field: 'rounded-r-none' } } },
  states: [
    { part: 'field', selector: ':has(> input[readonly])', styles: { '': 'bg-surface-sunken' } },
    { part: 'field', selector: ':has(> [aria-invalid="true"])', styles: { '': 'inset-ring inset-ring-danger forced-colors:border-2' } },
    { part: 'field', selector: ':has(> :disabled)', styles: { '': 'bg-surface-sunken text-ink-faint cursor-not-allowed inset-ring inset-ring-border-strong forced-colors:border-[GrayText] forced-colors:text-[GrayText]' } },
  ],
}
