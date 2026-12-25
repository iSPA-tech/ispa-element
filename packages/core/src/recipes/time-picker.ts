import { datePickerRecipe } from './picker.ts'
import type { Recipe } from './types.ts'

// What the time picker puts around the columns: the footer with Now and OK. The buttons are the date picker's.
export const timePickerRecipe: Recipe = {
  block: 'ispa-time-picker',
  root: '',
  parts: {
    body: { base: 'flex flex-col' },
    footer: { base: 'mt-2 flex items-center justify-between border-t border-border pt-2' },
    now: datePickerRecipe.parts.today!,
    ok: datePickerRecipe.parts.ok!,
  },
  variants: {},
  defaults: {},
  // The default width. Off when the page sets a width of its own.
  flags: { sized: 'w-36' },
}
