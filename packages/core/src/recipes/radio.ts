import { CHOICE_FOCUS, CHOICE_RESET, CHOICE_ROW } from './checkbox.ts'
import type { Recipe, RecipeState } from './types.ts'

// The dot is an inset ring that grows: 1px of border when off, 5px of the primary colour around a white centre when on. Each state says the
// width and the colour, because the compiled CSS cannot take one of them from another state. Forced colours removes the ring, so a real
// border draws the same dot there.
const DOT =
  'size-4 shrink-0 cursor-[inherit] appearance-none rounded-full bg-surface inset-ring inset-ring-border-strong transition-[box-shadow] duration-fast ease-standard ' +
  'checked:bg-white checked:inset-ring-[5px] checked:inset-ring-primary-mark disabled:bg-surface-sunken disabled:checked:inset-ring-[5px] disabled:checked:inset-ring-border-strong motion-reduce:transition-none ' +
  'forced-colors:border forced-colors:border-[CanvasText] forced-colors:checked:border-[5px] forced-colors:checked:border-[Highlight] ' +
  'forced-colors:disabled:border-[GrayText] forced-colors:disabled:checked:border-[GrayText] ' +
  CHOICE_RESET
// Said again for the focus, where many host themes give an input a shadow.
const FOCUS_RING: RecipeState[] = [
  { part: 'input', selector: ':focus', styles: { '': 'inset-ring inset-ring-border-strong' } },
  { part: 'input', selector: ':checked:focus', styles: { '': 'inset-ring-[5px] inset-ring-primary-mark' } },
]

export const radioRecipe: Recipe = {
  block: 'ispa-radio',
  root: CHOICE_ROW,
  parts: {
    input: { base: `${DOT} enabled:not-checked:hover:inset-ring-ink-faint/60 expressive:ease-spring expressive:duration-base ${CHOICE_FOCUS}`, reset: 'input' },
    label: { base: '' },
  },
  variants: {},
  defaults: {},
  states: FOCUS_RING,
}

/** Radios in a row, or cards in columns: `--cols` on the group says how many from 640px up. */
export const radioGroupRecipe: Recipe = {
  block: 'ispa-radio-group',
  root: '',
  parts: {},
  variants: {
    layout: {
      row: 'inline-flex flex-wrap items-center gap-x-4 gap-y-2',
      column: 'inline-flex flex-col items-start gap-y-2',
      cards: 'grid grid-cols-1 gap-3 sm:[grid-template-columns:repeat(var(--cols,1),minmax(0,1fr))]',
    },
  },
  defaults: { layout: 'row' },
}

/** One choice as a card. The card is the label, so a click anywhere chooses it. */
export const radioCardRecipe: Recipe = {
  block: 'ispa-radio-card',
  root:
    'flex cursor-pointer items-start gap-3 rounded-lg border border-border-strong bg-surface p-4 text-sm text-ink transition-[box-shadow,border-color] duration-fast ease-standard ' +
    'hover:border-ink-faint/60 has-checked:border-primary-mark has-checked:ring-2 has-checked:ring-primary-mark has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus ' +
    'has-disabled:cursor-not-allowed has-disabled:border-border-strong has-disabled:bg-surface-sunken has-disabled:text-ink-faint motion-reduce:transition-none',
  parts: {
    // The card shows the focus.
    input: { base: `mt-0.5 outline-none ${DOT}`, reset: 'input' },
    text: { base: 'flex min-w-0 flex-1 flex-col gap-1' },
    label: { base: 'font-semibold break-words' },
    description: { base: 'break-words text-ink-muted' },
    extra: { base: 'shrink-0 ps-2 font-semibold' },
  },
  variants: {},
  defaults: {},
  // A disabled card dims its description too, or it reads brighter than the title.
  nested: [{ parent: ':has(:disabled)', part: 'description', apply: 'text-ink-faint', utility: '[:has(:disabled)>*>&]:text-ink-faint', deep: true }],
  states: FOCUS_RING,
}
