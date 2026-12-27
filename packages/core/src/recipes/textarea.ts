import { FIELD_FILL, FIELD_MOVE, FIELD_TONE, NATIVE_CONTROL_RESET } from './field.ts'
import type { Recipe, RecipeStyle } from './types.ts'

const tone = (name: string): RecipeStyle => ({ parts: { field: `inset-ring ${FIELD_TONE[name]}` } })

/** `field` is the box with the native `textarea` in it; the count stands under it. */
export const textareaRecipe: Recipe = {
  block: 'ispa-textarea',
  root: 'relative block w-full min-w-0 text-sm pointer-coarse:text-base',
  parts: {
    field: { base: `block rounded-lg ${FIELD_FILL} ${FIELD_MOVE}` },
    input: {
      base: `block w-full min-w-0 bg-transparent px-[11px] py-[5px] leading-[22px] text-inherit outline-none placeholder:text-ink-faint disabled:cursor-not-allowed disabled:resize-none ${NATIVE_CONTROL_RESET}`,
      reset: 'input',
    },
    count: { base: 'mt-0.5 block text-right text-xs text-ink-faint tabular-nums' },
  },
  variants: {
    tone: { default: tone('default'), error: tone('error'), warning: tone('warning') },
    // `grow`: the height follows the text, up to the `max-height` of the page. A script does the same where a browser has no `field-sizing`.
    height: { drag: { parts: { input: 'resize-y' } }, grow: { parts: { input: 'field-sizing-content resize-none' } } },
  },
  defaults: { tone: 'default', height: 'drag' },
  states: [
    { part: 'field', selector: ':has(> textarea[readonly])', styles: { '': 'bg-surface-sunken' } },
    { part: 'field', selector: ':has(> [aria-invalid="true"])', styles: { '': 'inset-ring inset-ring-danger forced-colors:border-2' } },
    { part: 'field', selector: ':has(> :disabled)', styles: { '': 'bg-surface-sunken text-ink-faint cursor-not-allowed inset-ring inset-ring-border-strong forced-colors:border-[GrayText] forced-colors:text-[GrayText]' } },
  ],
}
