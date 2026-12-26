import { datePickerRecipe } from './picker.ts'
import type { Recipe } from './types.ts'

// What the range picker puts in the frame and the panel of a picker.
export const rangePickerRecipe: Recipe = {
  block: 'ispa-range-picker',
  root: '',
  parts: {
    separator: { base: 'flex shrink-0 items-center text-ink-faint' },
    arrow: { base: 'size-4' },
    // The field whose end is being chosen, on top of the input of the picker.
    current: { base: '' },
    body: datePickerRecipe.parts.body!,
    presets: datePickerRecipe.parts.presets!,
    preset: datePickerRecipe.parts.preset!,
    main: datePickerRecipe.parts.main!,
    panels: datePickerRecipe.parts.panels!,
    footer: { base: 'mt-2 flex items-center justify-end border-t border-border pt-2' },
    ok: datePickerRecipe.parts.ok!,
  },
  variants: {},
  defaults: {},
  // The default width. Off when the page sets a width of its own.
  flags: { sized: 'w-72' },
  // Only while the panel is open. As a rule on the block it also wins over the reset of the input, whichever file loads last.
  nested: [
    { parent: '[data-open]', part: 'current', apply: 'font-semibold', utility: '[[data-open]>*>&]:font-semibold', deep: true },
    // Weight alone is a faint cue for which end the panel is choosing.
    { parent: '[data-open]', part: 'current', apply: 'rounded-sm', utility: '[[data-open]>*>&]:rounded-sm', deep: true },
    { parent: '[data-open]', part: 'current', apply: 'bg-primary-soft', utility: '[[data-open]>*>&]:bg-primary-soft', deep: true },
  ],
}
