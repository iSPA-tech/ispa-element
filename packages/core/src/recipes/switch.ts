import type { Recipe, RecipeState, RecipeStyle } from './types.ts'

const ICON = 'absolute inset-0 flex items-center justify-center transition-opacity duration-base ease-standard motion-reduce:transition-none'
const tone = (track: string, icon: string): RecipeStyle => ({ parts: { track, 'icon-on': icon, 'icon-off': icon } })
const size = (control: string, track: string, knob: string): RecipeStyle => ({ parts: { control, track, knob } })

// Plain HTML has a native checkbox over the drawing (`input`, last in the control), and the look follows it. The colour when on is a modifier
// of the control: `ispa-switch__control--primary`.
const ON: Record<string, [track: string, icon: string]> = {
  '': ['bg-success', 'text-success'],
  secondary: ['bg-ink-faint', 'text-base-500'],
  primary: ['bg-primary-mark', 'text-primary-mark'],
  success: ['bg-success', 'text-success'],
  warning: ['bg-warning', 'text-warning'],
  danger: ['bg-danger', 'text-danger'],
  info: ['bg-info', 'text-info'],
}
const pick = (at: 0 | 1) => Object.fromEntries(Object.entries(ON).map(([name, classes]) => [name, classes[at]]))
const NATIVE: RecipeState[] = [
  { part: 'control', selector: ':has(> :checked) > .ispa-switch__track', styles: pick(0) },
  { part: 'control', selector: ':has(> :checked) > .ispa-switch__knob', styles: { '': 'translate-x-5 rtl:-translate-x-5' } },
  { part: 'control', selector: ':has(> :checked) .ispa-switch__icon-on', styles: pick(1) },
  { part: 'control', selector: ':has(> :checked) .ispa-switch__icon-on', styles: { '': 'opacity-100' } },
  { part: 'control', selector: ':has(> input:not(:checked)) .ispa-switch__icon-on', styles: { '': 'opacity-0' } },
  { part: 'control', selector: ':has(> :checked) .ispa-switch__icon-off', styles: { '': 'opacity-0' } },
  { part: 'control', selector: ':has(> :disabled)', styles: { '': 'cursor-not-allowed opacity-50' } },
  { part: 'control', selector: ':has(> :checked) + .ispa-switch__label', styles: { '': 'text-ink' } },
]

export const switchRecipe: Recipe = {
  block: 'ispa-switch',
  root: 'items-center justify-between',
  parts: {
    text: { base: 'mr-3 flex flex-col' },
    title: { base: 'block text-sm font-medium text-ink' },
    desc: { base: 'text-sm leading-normal text-ink-muted' },
    control: { base: 'relative inline-flex shrink-0 cursor-pointer rounded-full disabled:cursor-not-allowed disabled:opacity-50', reset: 'button' },
    track: { base: 'absolute rounded-full transition-colors duration-base ease-standard motion-reduce:transition-none' },
    knob: { base: 'absolute rounded-full bg-white shadow transition-[translate] duration-base ease-spring motion-reduce:transition-none' },
    // motion-reduce: an endless turn never settles under the tokens clamp; the ring stands still there.
    spinner: { base: 'absolute inset-1 animate-spin rounded-full border-2 border-current border-r-transparent text-ink-faint motion-reduce:animate-none' },
    'icon-on': { base: ICON },
    'icon-off': { base: ICON },
    glyph: { base: 'size-3' },
    label: { base: 'ml-3 mr-auto text-sm font-medium', reset: 'text' },
    input: { base: 'absolute inset-0 size-full cursor-[inherit] rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus', reset: 'input' },
  },
  variants: {
    // The knob travels 20px in every size.
    size: {
      // A slim track with the knob overlapping it.
      small: size('h-5 w-10', 'inset-0.5', 'start-0 top-0 size-5 border border-border'),
      medium: size('h-6 w-11', 'inset-0', 'start-0.5 top-0.5 size-5'),
      big: size('h-7 w-12', 'inset-0', 'start-0.5 top-0.5 size-6 border border-border'),
    },
    // Track fill, and icon colour on the white knob.
    tone: {
      default: tone('bg-border-strong', 'text-base-500'),
      secondary: tone('bg-ink-faint', 'text-base-500'),
      primary: tone('bg-primary-mark', 'text-primary-mark'),
      success: tone('bg-success', 'text-success'),
      warning: tone('bg-warning', 'text-warning'),
      danger: tone('bg-danger', 'text-danger'),
      info: tone('bg-info', 'text-info'),
    },
  },
  defaults: { size: 'medium', tone: 'default' },
  flags: {
    'with-text': 'flex',
    alone: 'inline-flex',
    'float-right': { parts: { text: 'grow' } },
    // Without a state text the button takes the free space after it.
    bare: { parts: { control: 'mr-auto' } },
    on: { parts: { knob: 'translate-x-5 rtl:-translate-x-5', 'icon-on': 'opacity-100', 'icon-off': 'opacity-0', label: 'text-ink' } },
    off: { parts: { 'icon-on': 'opacity-0', 'icon-off': 'opacity-100', label: 'text-ink-muted' } },
    blocked: { parts: { label: 'cursor-not-allowed' } },
    clickable: { parts: { label: 'cursor-pointer' } },
  },
  states: NATIVE,
}
