import type { Recipe, RecipeStyle } from './types.ts'

const tone = (classes: string): RecipeStyle => ({ parts: { help: classes } })

/**
 * A label, its control, and the lines under it. The message takes the place of the space under the item (`with-help`), so an error that
 * appears moves nothing.
 */
export const formItemRecipe: Recipe = {
  block: 'ispa-form-item',
  root: 'flex min-w-0',
  parts: {
    label: { base: 'relative flex max-w-full items-center text-sm text-ink/88' },
    required: { base: 'me-1 inline-block font-[SimSun,sans-serif] text-sm leading-none text-danger dark:text-danger-ink' },
    body: { base: 'flex min-w-0 flex-[1_1_auto] flex-col' },
    control: { base: 'relative flex min-h-8 items-center' },
    // The control fills the line, as in the Vue form.
    field: { base: 'max-w-full min-w-0 flex-auto' },
    help: { base: 'min-h-6 pt-1.5 text-xs/4', reset: 'text' },
    extra: { base: 'min-h-6 pt-1.5 text-xs/4 text-ink-faint', reset: 'text' },
  },
  variants: {
    layout: {
      vertical: { root: 'flex-col', parts: { label: 'mb-2 min-h-[22px]' } },
      // The label has a column of its own from 640px up: `--label-width` on the item or on the form.
      horizontal: { root: 'flex-col sm:flex-row', parts: { label: 'mb-2 min-h-[22px] sm:mb-0 sm:min-h-8 sm:w-(--label-width,8rem) sm:shrink-0 sm:justify-end sm:pe-3' } },
    },
    tone: {
      default: tone('text-ink-faint'),
      error: tone('text-danger-ink'),
      warning: tone('text-warning dark:text-warning-ink'),
      success: tone('text-success dark:text-success-ink'),
    },
  },
  defaults: { layout: 'vertical', tone: 'default' },
  flags: { gap: '[:where(&)]:mb-6' },
}
