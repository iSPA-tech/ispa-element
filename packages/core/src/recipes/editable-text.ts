import type { Recipe } from './types.ts'

const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus'
const BUTTON = `grid size-9 shrink-0 place-items-center rounded-md ${FOCUS}`
const QUIET = `${BUTTON} text-ink-muted hover:bg-surface-sunken hover:text-ink`

export const editableTextRecipe: Recipe = {
  block: 'ispa-editable-text',
  root: 'inline-flex max-w-full flex-col gap-1 data-[state=editing]:w-full data-[state=saving]:w-full',
  parts: {
    view: { base: 'inline-flex max-w-full items-center gap-1' },
    text: { base: 'min-w-0 break-words data-[empty=true]:text-ink-muted', reset: 'text' },
    edit: { base: QUIET, reset: 'button' },
    row: { base: 'flex w-full items-center gap-1' },
    input: {
      base: `min-h-9 w-0 min-w-0 flex-1 rounded-md bg-surface px-2 text-ink inset-ring inset-ring-border-strong ${FOCUS} read-only:bg-surface-sunken aria-invalid:inset-ring-danger`,
      reset: 'input',
    },
    save: { base: `${BUTTON} bg-primary text-on-primary hover:bg-primary-hover aria-disabled:cursor-default aria-disabled:hover:bg-primary`, reset: 'button' },
    cancel: { base: `${QUIET} aria-disabled:cursor-default aria-disabled:opacity-60`, reset: 'button' },
    icon: { base: 'size-4' },
    spinner: { base: 'size-4 animate-spin motion-reduce:animate-none' },
    error: { base: 'text-sm text-danger-ink', reset: 'text' },
    saving: { base: 'sr-only' },
  },
  variants: {},
  defaults: {},
  // React only: the reset of the text takes off the weight that a `strong` has from the browser.
  flags: { strong: { parts: { text: '[font-weight:bolder]' } } },
}
