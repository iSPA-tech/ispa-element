import { PANEL_POP } from './panel.ts'
import type { Recipe } from './types.ts'

// The date picker and the frame, panel, calendar and time columns that the other pickers share with it.
// A ring whose colour changes with a state is drawn once with a variable, and the state sets only the variable: the compiled
// CSS cannot join a ring and a colour that two classes set. Every utility is written out, because Tailwind finds classes as literal text.

const RING = 'inset-ring inset-ring-(--field-ring)'
const FOCUS_CELL = 'outline-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus'

export const pickerRecipe: Recipe = {
  block: 'ispa-picker',
  root: 'relative inline-flex min-w-0 items-center align-middle pointer-coarse:text-base',
  parts: {
    field: {
      base:
        `flex min-w-0 flex-1 items-center gap-1 bg-surface text-ink ${RING} transition-[box-shadow,background-color] duration-fast ease-standard motion-reduce:transition-none ` +
        'has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-0',
    },
    input: {
      base: 'h-full min-w-0 flex-1 bg-transparent p-0 text-inherit outline-none placeholder:text-ink-faint disabled:cursor-not-allowed',
      reset: 'input',
    },
    suffix: { base: 'ml-auto flex size-4 shrink-0 items-center justify-center text-ink-faint' },
    clear: { base: 'relative before:absolute before:-inset-1 pointer-coarse:before:-inset-3.5 hidden size-4 cursor-pointer items-center justify-center rounded-full hover:text-ink-muted [@media(hover:none)]:flex', reset: 'button' },
    'clear-icon': { base: 'size-3.5' },
    icon: { base: 'size-4' },
    // Why the typed text was not taken, under the field.
    error: { base: 'basis-full pt-1.5 text-xs text-danger-ink' },
  },
  variants: {
    size: {
      xs: { root: 'text-xs', parts: { field: 'rounded-md pl-2 pr-1.5' } },
      sm: { root: 'text-xs', parts: { field: 'rounded-md pl-2 pr-1.5' } },
      base: { root: 'text-sm', parts: { field: 'rounded-md pl-[11px] pr-2' } },
      md: { root: 'text-sm', parts: { field: 'rounded-md pl-3 pr-2' } },
      lg: { root: 'text-base', parts: { field: 'rounded-md pl-3 pr-2.5' } },
    },
    // Apart from the size, because a field that grows with its content has none.
    height: {
      'h-xs': { root: 'h-6', parts: { field: 'h-full' } },
      'h-sm': { root: 'h-7', parts: { field: 'h-full' } },
      'h-base': { root: 'h-8', parts: { field: 'h-full' } },
      'h-md': { root: 'h-9', parts: { field: 'h-full' } },
      'h-lg': { root: 'h-10', parts: { field: 'h-full' } },
      // With a message under it, the field keeps the height and the root grows.
      'noted-xs': { root: 'flex-wrap', parts: { field: 'h-6' } },
      'noted-sm': { root: 'flex-wrap', parts: { field: 'h-7' } },
      'noted-base': { root: 'flex-wrap', parts: { field: 'h-8' } },
      'noted-md': { root: 'flex-wrap', parts: { field: 'h-9' } },
      'noted-lg': { root: 'flex-wrap', parts: { field: 'h-10' } },
    },
    tone: {
      // The same edge as `FIELD_TONE`: neutral on hover, the focus colour and its halo on focus.
      default: { parts: { field: '[--field-ring:var(--color-border-strong)] has-[:focus-visible]:outline-focus/20 hover:[--field-ring:color-mix(in_oklab,var(--color-ink-faint)_60%,transparent)] has-[:focus-visible]:[--field-ring:var(--color-focus)]' } },
      error: { parts: { field: '[--field-ring:var(--color-danger)] has-[:focus-visible]:outline-danger/20' } },
      warning: { parts: { field: '[--field-ring:var(--color-warning)] has-[:focus-visible]:outline-warning/20' } },
    },
  },
  defaults: { size: 'base', height: 'h-base', tone: 'default' },
  flags: {
    disabled: { parts: { field: 'bg-surface-sunken text-ink-faint cursor-not-allowed hover:[--field-ring:var(--color-border-strong)]' } },
    capped: 'max-w-full',
    // The clear button can be used: it takes the icon's place while the pointer is over the field (see `nested`).
    // A screen without hover shows the button all the time, so the icon steps aside.
    clearable: { parts: { icon: '[@media(hover:none)]:hidden' } },
  },
  nested: [
    { parent: ':hover', part: 'clear', apply: '[@media(hover:hover)]:flex', utility: 'group-hover/picker:flex', deep: true },
    { parent: ':hover', part: 'icon', apply: '[@media(hover:hover)]:hidden', utility: 'group-hover/picker:hidden', flag: 'clearable', deep: true },
  ],
  // Plain HTML: the native inputs of the field say it.
  states: [
    { part: 'field', selector: ':has(> [aria-invalid="true"])', styles: { '': '[--field-ring:var(--color-danger)]' } },
    { part: 'field', selector: ':not(:has(> :enabled))', styles: { '': 'bg-surface-sunken text-ink-faint cursor-not-allowed [--field-ring:var(--color-border-strong)]' } },
  ],
}

export const pickerPanelRecipe: Recipe = {
  block: 'ispa-picker-panel',
  root:
    'fixed top-0 left-0 z-(--z-tip) max-w-[calc(100vw-1rem)] animate-fade-in overflow-x-auto not-data-placement:invisible rounded-lg bg-surface text-sm text-ink shadow-lg ' +
    'inset-ring inset-ring-(--panel-ring) [--panel-ring:var(--color-border)] ' +
    `${PANEL_POP} ` +
    // The frosted surface, with the ring colour as a variable (see above).
    'depth:bg-glass depth:backdrop-blur-md depth:[--panel-ring:var(--color-glass-line)] depth:shadow-lift',
  parts: {},
  variants: {},
  defaults: {},
  flags: { padded: 'p-3' },
}

const HEAD = 'flex size-8 cursor-pointer items-center justify-center rounded-md text-ink-muted outline-0 hover:bg-surface-hover hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus'

export const pickerCalendarRecipe: Recipe = {
  block: 'ispa-picker-calendar',
  root: '@container w-[min(17rem,calc(100vw-3.5rem))]',
  parts: {
    header: { base: 'mb-2 flex flex-wrap items-center justify-between gap-1' },
    side: { base: 'flex' },
    // A year or a decade at a time; it leaves a narrow panel.
    jump: { base: `${HEAD} @max-[16rem]:hidden`, reset: 'button' },
    step: { base: HEAD, reset: 'button' },
    chevron: { base: 'size-4' },
    title: { base: 'flex min-w-0 flex-1 basis-32 items-center justify-center @max-[16rem]:order-last @max-[16rem]:basis-full' },
    label: {
      base: 'cursor-pointer rounded-md px-2 py-1 text-sm font-semibold text-ink outline-0 hover:text-primary-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus',
      reset: 'button',
    },
    decade: { base: 'px-2 py-1 text-sm font-semibold text-ink' },
    days: { base: 'grid gap-y-0.5' },
    weekdays: { base: 'grid grid-cols-7' },
    weekday: { base: 'flex min-h-8 min-w-0 items-center justify-center text-xs font-medium text-ink-faint' },
    'weekday-short': { base: '@max-[16rem]:hidden' },
    'weekday-narrow': { base: 'hidden @max-[16rem]:inline' },
    week: { base: 'grid grid-cols-7 gap-y-0.5' },
    cells: { base: 'grid gap-y-1' },
  },
  variants: {
    columns: {
      three: { parts: { cells: 'grid-cols-3' } },
      four: { parts: { cells: 'grid-cols-4' } },
    },
  },
  defaults: { columns: 'three' },
}

// A day, month, quarter or year. The flags are in the order in which they win.
export const pickerCellRecipe: Recipe = {
  block: 'ispa-picker-cell',
  root: `flex min-h-8 min-w-0 cursor-pointer items-center justify-center rounded-md text-ink ${FOCUS_CELL}`,
  parts: {},
  variants: {},
  defaults: {},
  flags: {
    // Not selected. Two hover colours on one element would be decided by the order of Tailwind's classes.
    idle: 'hover:bg-surface-hover',
    wide: 'px-2',
    outside: 'text-ink-faint',
    disabled: 'cursor-not-allowed text-ink-faint opacity-50 hover:bg-transparent',
    'in-range': 'bg-primary-soft',
    selected: 'bg-primary text-on-primary hover:bg-primary-hover',
    today: 'inset-ring inset-ring-primary-mark',
  },
}

export const pickerTimeRecipe: Recipe = {
  block: 'ispa-picker-time',
  root: 'flex gap-1',
  parts: { column: { base: 'max-h-56 min-w-10 flex-1 overflow-y-auto' } },
  variants: {},
  defaults: {},
}

export const pickerOptionRecipe: Recipe = {
  block: 'ispa-picker-option',
  root: `flex min-h-8 cursor-pointer items-center justify-center rounded-md px-2 text-ink tabular-nums hover:bg-surface-hover ${FOCUS_CELL}`,
  parts: {},
  variants: {},
  defaults: {},
  flags: { selected: 'bg-primary-soft font-semibold text-primary-ink' },
}

const BUTTON = 'min-h-7 cursor-pointer rounded-md px-2 text-sm outline-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus'

// What the date picker puts around the calendar: presets on the side and the footer under it.
export const datePickerRecipe: Recipe = {
  block: 'ispa-date-picker',
  root: '',
  parts: {
    body: { base: 'flex flex-wrap gap-3' },
    presets: { base: 'flex min-w-24 flex-col gap-1' },
    preset: { base: `${BUTTON} text-left text-primary-ink hover:bg-primary-soft`, reset: 'button' },
    main: { base: 'flex flex-col' },
    panels: { base: 'flex flex-wrap gap-3' },
    footer: { base: 'mt-2 flex items-center justify-between border-t border-border pt-2' },
    today: { base: `${BUTTON} text-primary-ink hover:bg-primary-soft`, reset: 'button' },
    ok: { base: `${BUTTON} bg-primary text-on-primary hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50`, reset: 'button' },
  },
  variants: {},
  defaults: {},
  // The default width. Off when the page sets a width of its own.
  flags: { sized: 'w-48' },
}
