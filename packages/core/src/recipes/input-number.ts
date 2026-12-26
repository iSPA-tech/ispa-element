import { FIELD_ADDON } from './field.ts'
import type { Recipe, RecipeStyle } from './types.ts'

const STEPPER =
  'flex aspect-square h-full shrink-0 cursor-pointer items-center justify-center text-ink-muted transition-colors duration-fast hover:bg-surface-sunken hover:text-primary-ink disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent motion-reduce:transition-none'
const size = (root: string, radius: string, padding: string): RecipeStyle => ({
  root,
  parts: { field: radius, input: padding, 'addon-before': padding, 'addon-after': padding },
})
const tone = (field: string): RecipeStyle => ({ parts: { field } })

export const inputNumberRecipe: Recipe = {
  block: 'ispa-input-number',
  root: 'inline-flex min-w-0 items-stretch align-middle pointer-coarse:text-base',
  parts: {
    'addon-before': { base: `-mr-px rounded-l-md ${FIELD_ADDON}` },
    'addon-after': { base: `-ml-px rounded-r-md ${FIELD_ADDON}` },
    field: {
      base:
        'relative flex min-w-0 flex-1 items-center overflow-hidden transition-[box-shadow,background-color] duration-fast ease-standard motion-reduce:transition-none has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-0',
    },
    input: {
      base: 'h-full min-w-0 flex-1 bg-transparent py-0 text-inherit outline-none placeholder:text-ink-faint disabled:cursor-not-allowed',
      reset: 'input',
    },
    // The square buttons at the sides of the stepper look.
    decrease: { base: `border-r border-border ${STEPPER}`, reset: 'button' },
    increase: { base: `border-l border-border ${STEPPER}`, reset: 'button' },
    'step-icon': { base: 'size-3.5' },
    // The two small buttons of the default look.
    controls: {
      base: 'absolute inset-y-px right-px flex w-[22px] flex-col border-l border-border bg-surface opacity-0 transition-opacity duration-fast motion-reduce:transition-none',
    },
    control: {
      base: 'flex min-h-0 flex-1 cursor-pointer items-center justify-center text-ink-faint hover:text-primary-ink disabled:cursor-not-allowed disabled:opacity-40',
      reset: 'button',
    },
    'control-down': { base: 'border-t border-border' },
    'control-icon': { base: 'size-2.5' },
  },
  variants: {
    size: {
      xs: size('h-(--control-h-xs) text-xs', 'rounded-md', 'px-2'),
      sm: size('h-(--control-h-sm) text-xs', 'rounded-md', 'px-2'),
      base: size('h-(--control-h) text-sm', 'rounded-md', 'px-[11px]'),
      md: size('h-(--control-h-md) text-sm', 'rounded-md', 'px-3'),
      lg: size('h-(--control-h-lg) text-base', 'rounded-md', 'px-3'),
    },
    // Ring, surface and text of the field. `disabled` is a tone of its own, so that no hover ring is left on it.
    tone: {
      default: tone('bg-surface text-ink inset-ring inset-ring-border-strong hover:inset-ring-ink-faint/60 has-[:focus-visible]:inset-ring-focus has-[:focus-visible]:outline-focus/20'),
      error: tone('bg-surface text-ink inset-ring inset-ring-danger has-[:focus-visible]:inset-ring-danger has-[:focus-visible]:outline-danger/20'),
      warning: tone('bg-surface text-ink inset-ring inset-ring-warning has-[:focus-visible]:inset-ring-warning has-[:focus-visible]:outline-warning/20'),
      disabled: tone('bg-surface-sunken text-ink-faint cursor-not-allowed inset-ring inset-ring-border-strong'),
    },
    look: {
      plain: '',
      stepper: { parts: { input: 'text-center' } },
    },
  },
  defaults: { size: 'base', tone: 'default', look: 'plain' },
  flags: {
    // The default width. Off when the page sets a width of its own.
    sized: 'w-[90px]',
    'sized-stepper': 'w-[144px]',
    // An addon takes the corners on its side.
    'joined-before': { parts: { field: 'rounded-l-none' } },
    'joined-after': { parts: { field: 'rounded-r-none' } },
  },
  nested: [
    { parent: ':hover', part: 'controls', apply: '[@media(hover:hover)]:opacity-100', utility: 'group-hover/number:opacity-100', deep: true },
    { parent: ':focus-within', part: 'controls', apply: 'opacity-100', utility: 'group-focus-within/number:opacity-100', deep: true },
  ],
  states: [
    // The browser's own arrows of `type="number"`.
    { part: 'input', selector: '[type="number"]', styles: { '': '[appearance:textfield]' } },
    { part: 'input', selector: '::-webkit-inner-spin-button', styles: { '': 'm-0 appearance-none' } },
    { part: 'field', selector: ':has(> input[readonly])', styles: { '': 'bg-surface-sunken' } },
    { part: 'field', selector: ':has([aria-invalid="true"])', styles: { '': 'inset-ring inset-ring-danger' } },
    { part: 'field', selector: ':has(> input:disabled)', styles: { '': 'bg-surface-sunken text-ink-faint cursor-not-allowed inset-ring inset-ring-border-strong' } },
    { part: 'field', selector: ':has(> input:disabled) > .ispa-input-number__controls', styles: { '': 'hidden' } },
  ],
}
