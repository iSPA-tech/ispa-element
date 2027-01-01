import { FIELD_FILL, FIELD_MOVE, FIELD_RADIUS, FIELD_TEXT, FIELD_TONE, CONTROL_HEIGHT, NATIVE_CONTROL_RESET } from './field.ts'
import { GLASS, PANEL_POP } from './panel.ts'
import type { Recipe, RecipeStyle } from './types.ts'

type Size = keyof typeof FIELD_RADIUS
/** The arrow stands nearer to the edge than the text. */
export const SELECT_PADDING: Record<Size, string> = { xs: 'pl-2 pr-1.5', sm: 'pl-2 pr-1.5', base: 'pl-[11px] pr-2', md: 'pl-3 pr-2', lg: 'pl-3 pr-2.5' }
/**
 * Several values: the tags wrap, and the arrow stands over the end of the field, out of the lines of tags, so the field keeps room for it.
 * The sides are logical: from right to left the arrow is at the left.
 */
export const SELECT_MANY_PADDING: Record<Size, string> = { xs: 'ps-2 pe-7', sm: 'ps-2 pe-7', base: 'ps-[11px] pe-7', md: 'ps-3 pe-7', lg: 'ps-3 pe-7' }
/** A tag is 6 to 8px lower than the field (3px above and below it), so a field with one line of tags has the height of its size. */
export const SELECT_TAG: Record<Size, string> = { xs: 'h-4.5 text-xs', sm: 'h-5.5 text-xs', base: 'h-6 text-xs', md: 'h-7 text-xs', lg: 'h-8 text-sm' }
/** The input is as high as a tag when it has a line of its own. */
export const SELECT_TAG_LINE: Record<Size, string> = { xs: 'min-h-4.5', sm: 'min-h-5.5', base: 'min-h-6', md: 'min-h-7', lg: 'min-h-8' }
// The native select covers the whole field, so the text starts where the field's own padding would put it, and stops before the arrow.
const NATIVE_PADDING: Record<Size, string> = { xs: 'pl-2 pr-6.5', sm: 'pl-2 pr-6.5', base: 'pl-[11px] pr-7', md: 'pl-3 pr-7', lg: 'pl-3 pr-7.5' }
const size = (name: Size): RecipeStyle => ({
  root: `${CONTROL_HEIGHT[name].replace('h-', 'min-h-')} ${FIELD_TEXT[name]}`,
  parts: {
    field: `${FIELD_RADIUS[name]} ${SELECT_PADDING[name]}`,
    native: `${FIELD_RADIUS[name]} ${NATIVE_PADDING[name]}`,
    tag: SELECT_TAG[name],
    control: SELECT_TAG_LINE[name],
  },
})
const tone = (name: string): RecipeStyle => ({ parts: { field: `inset-ring ${FIELD_TONE[name]}` } })

const DISABLED = 'bg-surface-sunken text-ink-faint cursor-not-allowed inset-ring inset-ring-border-strong forced-colors:border-[GrayText] forced-colors:text-[GrayText]'

/** The field of a select. Either a native `select` lies in it (`native`), or a text input that filters a list of our own. */
export const selectRecipe: Recipe = {
  block: 'ispa-select',
  root: 'relative inline-flex min-w-[120px] items-stretch align-middle pointer-coarse:text-base',
  parts: {
    field: { base: `relative flex min-w-0 flex-1 cursor-pointer items-center gap-1 ${FIELD_FILL} ${FIELD_MOVE}` },
    native: {
      base: `absolute inset-0 size-full cursor-[inherit] truncate bg-transparent text-inherit outline-none ${NATIVE_CONTROL_RESET}`,
      reset: 'input',
    },
    control: { base: 'relative flex h-full min-w-0 flex-1 items-center' },
    value: { base: 'pointer-events-none absolute inset-0 flex items-center' },
    text: { base: 'min-w-0 truncate' },
    input: {
      base: `h-full w-0 min-w-0 flex-1 cursor-[inherit] bg-transparent p-0 text-inherit outline-none disabled:cursor-not-allowed ${NATIVE_CONTROL_RESET}`,
      reset: 'input',
    },
    tag: { base: 'inline-flex max-w-full items-center gap-1 rounded-sm bg-surface-sunken pl-2 pr-1 text-ink' },
    'tag-remove': { base: 'flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-sm text-ink-muted hover:text-ink relative before:absolute before:-inset-1 pointer-coarse:before:-inset-3.5', reset: 'button' },
    'tag-icon': { base: 'size-3' },
    suffix: { base: 'pointer-events-none ml-auto flex size-4 shrink-0 items-center justify-center text-ink-faint' },
    arrow: { base: 'size-3.5 transition-transform duration-fast motion-reduce:transition-none' },
    spinner: { base: 'size-3 animate-spin rounded-full border-2 border-current border-r-transparent motion-reduce:animate-none' },
    clear: {
      base: 'pointer-events-auto relative hidden size-4 cursor-pointer items-center justify-center rounded-full text-ink-faint before:absolute before:-inset-1 pointer-coarse:before:-inset-3.5 hover:text-ink-muted [@media(hover:none)]:flex',
      reset: 'button',
    },
    'clear-icon': { base: 'size-3.5' },
    list: {
      base:
        'fixed top-0 left-0 z-(--z-tip) m-0 max-h-64 animate-fade-in overflow-y-auto not-data-placement:invisible rounded-lg border-0 bg-surface p-1 text-sm text-ink shadow-lg inset-ring inset-ring-border forced-colors:border forced-colors:border-[CanvasText] ' +
        `${PANEL_POP} ${GLASS}`,
    },
    group: { base: 'flex h-8 items-center px-3 text-xs text-ink-faint' },
    option: { base: 'flex h-8 cursor-pointer items-center gap-2 rounded-md px-3' },
    label: { base: 'min-w-0 flex-1 truncate' },
    check: { base: 'size-3.5 shrink-0 text-primary-ink' },
    empty: { base: 'px-3 py-4 text-center text-ink-faint' },
  },
  variants: {
    size: { xs: size('xs'), sm: size('sm'), base: size('base'), md: size('md'), lg: size('lg') },
    tone: { default: tone('default'), error: tone('error'), warning: tone('warning') },
  },
  defaults: { size: 'base', tone: 'default' },
  flags: {
    full: 'w-full',
    // Several values: the tags wrap, and the field grows with them.
    many: { parts: { field: 'flex-wrap py-[3px] pe-7', control: 'min-w-10', suffix: 'absolute inset-y-0 end-2 my-auto' } },
    faint: { parts: { value: 'text-ink-faint' } },
    // Nobody types in it, so it takes no room beside the tags and does not start a line of its own.
    fixed: { parts: { input: 'caret-transparent', control: 'min-w-0' } },
    // The ring marks the row the keyboard is on: the fill alone is nearly invisible on the list.
    active: { parts: { option: 'bg-surface-sunken inset-ring-2 inset-ring-focus forced-colors:outline-2 forced-colors:-outline-offset-2 forced-colors:outline-[Highlight]' } },
    chosen: { parts: { option: 'bg-primary-soft font-semibold' } },
    off: { parts: { option: 'cursor-not-allowed text-ink-faint forced-colors:text-[GrayText]' } },
    child: { parts: { option: 'pl-6' } },
  },
  nested: [
    { parent: '[data-open]', part: 'arrow', apply: 'rotate-180', utility: 'group-data-open/select:rotate-180', deep: true },
    { parent: '[data-clearable]:hover', part: 'clear', apply: 'flex', utility: 'group-hover/select:flex', deep: true },
    { parent: '[data-clearable]:hover', part: 'arrow', apply: 'hidden', utility: 'group-hover/select:hidden', deep: true },
    { parent: '[data-clearable]', part: 'arrow', apply: '[@media(hover:none)]:hidden', utility: '[@media(hover:none)]:hidden', deep: true },
  ],
  states: [
    { part: 'field', selector: ':has(> [aria-invalid="true"])', styles: { '': 'inset-ring inset-ring-danger forced-colors:border-2' } },
    // The text input of a list of our own is one step further in, where the rule below does not reach.
    { part: 'field', selector: ':has([role="combobox"]:disabled)', styles: { '': DISABLED } },
    // Only the select itself: an option can be disabled too.
    { part: 'field', selector: ':has(> :disabled)', styles: { '': DISABLED } },
  ],
}
