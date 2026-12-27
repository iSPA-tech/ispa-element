import type { Recipe } from './types.ts'

/** The row of a checkbox or a radio: the box and its text. */
export const CHOICE_ROW = 'inline-flex cursor-pointer items-center gap-2 text-sm text-ink has-disabled:cursor-not-allowed has-disabled:text-ink-faint'
export const CHOICE_FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus'
/** A box that a host theme may have drawn on the native control. The Vue component adds the rest of `NATIVE_CONTROL_RESET`. */
export const CHOICE_RESET = 'border-0 bg-none text-[length:inherit]'
const MARK = 'pointer-events-none absolute inset-0 hidden size-4 text-on-primary forced-colors:text-[HighlightText]'
// Forced colours removes the inset ring and replaces the background colours, so the box gets a border and system colours there.
const FORCED_BOX =
  'forced-colors:border forced-colors:border-[CanvasText] forced-colors:checked:border-[Highlight] forced-colors:checked:bg-[Highlight] ' +
  'forced-colors:indeterminate:border-[Highlight] forced-colors:indeterminate:bg-[Highlight] forced-colors:disabled:border-[GrayText] ' +
  'forced-colors:disabled:checked:border-[GrayText] forced-colors:disabled:checked:bg-[GrayText] forced-colors:disabled:indeterminate:border-[GrayText] forced-colors:disabled:indeterminate:bg-[GrayText]'

/** The block is the label. The marks are drawn over the native box, which keeps the keyboard and the form. */
export const checkboxRecipe: Recipe = {
  block: 'ispa-checkbox',
  root: CHOICE_ROW,
  parts: {
    box: { base: 'relative inline-flex size-4 shrink-0' },
    input: {
      base:
        'size-4 cursor-[inherit] appearance-none rounded-sm bg-surface inset-ring inset-ring-border-strong transition-colors duration-fast ease-standard ' +
        'checked:bg-primary-mark checked:inset-ring-primary-mark indeterminate:bg-primary-mark indeterminate:inset-ring-primary-mark enabled:not-checked:not-indeterminate:hover:inset-ring-ink-faint/60 ' +
        'disabled:bg-surface-sunken disabled:checked:bg-border-strong disabled:checked:inset-ring-border-strong ' +
        `disabled:indeterminate:bg-border-strong disabled:indeterminate:inset-ring-border-strong motion-reduce:transition-none ${CHOICE_FOCUS} ${CHOICE_RESET} ${FORCED_BOX}`,
      reset: 'input',
    },
    tick: { base: MARK },
    'tick-path': { base: 'expressive:animate-draw expressive:[stroke-dasharray:12]' },
    bar: { base: MARK },
    label: { base: '' },
  },
  variants: {},
  defaults: {},
  nested: [
    { parent: ':has(:checked:not(:indeterminate))', part: 'tick', apply: 'block', utility: 'peer-checked:block peer-indeterminate:hidden', deep: true },
    { parent: ':has(:indeterminate)', part: 'bar', apply: 'block', utility: 'peer-indeterminate:block', deep: true },
  ],
  states: [
    // Said again for the focus, where many host themes give an input a shadow.
    { part: 'input', selector: ':focus', styles: { '': 'inset-ring inset-ring-border-strong' } },
    { part: 'input', selector: ':is(:checked, :indeterminate):focus', styles: { '': 'inset-ring inset-ring-primary-mark' } },
    { part: 'input', selector: '[aria-invalid="true"]:not(:checked)', styles: { '': 'inset-ring inset-ring-danger' } },
  ],
}

/** Boxes that share a name. `note` is the line that says how many may be chosen. */
export const checkboxGroupRecipe: Recipe = {
  block: 'ispa-checkbox-group',
  root: 'inline-flex flex-wrap gap-x-4 gap-y-2',
  parts: { note: { base: 'min-h-5 basis-full text-xs text-ink-muted', reset: 'text' } },
  variants: {},
  defaults: {},
}
