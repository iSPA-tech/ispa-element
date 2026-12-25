import { datePickerRecipe } from './picker.ts'
import { rangePickerRecipe } from './range-picker.ts'
import type { Recipe } from './types.ts'

// What the time range picker puts in the frame and the panel of a picker. The two fields look like those of the range picker.
export const timeRangePickerRecipe: Recipe = {
  block: 'ispa-time-range-picker',
  root: '',
  parts: {
    separator: rangePickerRecipe.parts.separator!,
    arrow: rangePickerRecipe.parts.arrow!,
    current: rangePickerRecipe.parts.current!,
    body: datePickerRecipe.parts.main!,
    footer: rangePickerRecipe.parts.footer!,
    ok: datePickerRecipe.parts.ok!,
  },
  variants: {},
  defaults: {},
  // The default width. Off when the page sets a width of its own.
  flags: { sized: 'w-60' },
  nested: rangePickerRecipe.nested,
}
