import type { Recipe } from './types.ts'

const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus'

export const statTileRecipe: Recipe = {
  block: 'ispa-stat-tile',
  root: 'flex min-w-0 flex-col gap-1.5 bg-surface p-3.5 no-underline',
  parts: {
    head: { base: 'flex min-w-0 items-start gap-1.5' },
    dot: { base: 'mt-[7px] size-1.5 shrink-0 rounded-full' },
    label: { base: 'line-clamp-2 text-[13px] leading-5 text-ink-muted' },
    skeleton: { base: '' },
    'skeleton-block': { base: 'h-[30px] w-20 rounded-sm bg-surface-sunken animate-pulse motion-reduce:animate-none' },
    row: { base: 'flex flex-wrap items-baseline gap-x-1.5 gap-y-1' },
    value: { base: 'relative rounded-sm tabular-nums focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus' },
    figure: { base: 'text-2xl font-semibold leading-tight' },
    unit: { base: 'ml-0.5 text-sm font-medium text-ink-muted' },
    'unit-before': { base: 'mr-0.5 text-sm font-medium text-ink-muted' },
    final: { base: 'sr-only' },
    // The full number behind a short one: shown while the value (or the tile that is a link or a button) has the focus.
    exact: {
      base: 'pointer-events-none absolute bottom-full left-0 z-(--z-tip) mb-1 hidden w-max rounded-md bg-ink px-2 py-1 text-xs font-medium text-surface shadow-md',
    },
    // What tells at rest that a tile can be pressed.
    go: { base: 'ms-auto mt-0.5 size-4 shrink-0 text-ink-faint' },
    suffix: { base: 'text-sm font-medium text-ink-faint tabular-nums' },
    delta: { base: 'inline-flex items-center gap-0.5 rounded-sm px-1 py-px text-xs font-medium tabular-nums' },
    'delta-icon': { base: 'block size-3 shrink-0' },
    meter: { base: 'h-1 overflow-hidden rounded-full bg-track' },
    fill: { base: 'block h-full rounded-full' },
    badge: { base: 'self-start rounded-full px-2 py-px text-xs font-medium' },
    description: { base: 'text-xs leading-5 text-ink-faint' },
    // Loading: one block for each part the props ask for, at about its height.
    'skeleton-delta': { base: 'h-5 w-12 rounded-sm bg-surface-sunken animate-pulse motion-reduce:animate-none' },
    'skeleton-spark': { base: 'h-10 w-full rounded-sm bg-surface-sunken animate-pulse motion-reduce:animate-none' },
    'skeleton-meter': { base: 'h-1 w-full rounded-full bg-track animate-pulse motion-reduce:animate-none' },
    'skeleton-badge': { base: 'h-[18px] w-20 self-start rounded-full bg-surface-sunken animate-pulse motion-reduce:animate-none' },
  },
  variants: {
    // `cell` is the tile inside a strip: a hairline around it. The next tile covers the one between them and draws its own there.
    frame: {
      card: 'rounded-lg border border-border',
      cell: 'rounded-none border-0 shadow-[0_0_0_1px_var(--color-border)]',
    },
    element: {
      static: '',
      link: 'hover:bg-surface-hover transition-colors',
      button: 'hover:bg-surface-hover transition-colors w-full text-left cursor-pointer',
    },
    tone: {
      default: { parts: { badge: 'bg-surface-sunken text-ink-muted', fill: 'bg-primary-mark' } },
      success: { parts: { badge: 'bg-success-soft text-success-ink', fill: 'bg-primary-mark' } },
      warning: { parts: { dot: 'bg-warning-mark', badge: 'bg-warning-soft text-warning-ink', fill: 'bg-warning-mark' } },
      danger: { parts: { dot: 'bg-danger-mark', badge: 'bg-danger-soft text-danger-ink', fill: 'bg-danger-mark' } },
      info: { parts: { badge: 'bg-info-soft text-info-ink', fill: 'bg-primary-mark' } },
    },
    value: {
      ink: { parts: { figure: 'text-ink' } },
      'value-success': { parts: { figure: 'text-success-ink' } },
      'value-warning': { parts: { figure: 'text-warning-ink' } },
      'value-danger': { parts: { figure: 'text-danger-ink' } },
    },
    delta: {
      'delta-flat': { parts: { delta: 'bg-surface-sunken text-ink-muted' } },
      'delta-up': { parts: { delta: 'bg-success-soft text-success-ink' } },
      'delta-down': { parts: { delta: 'bg-danger-soft text-danger-ink' } },
    },
    // In a strip, an odd last tile fills the row of the two-column layout, up to the width where the strip has more columns.
    span: {
      'no-span': '',
      'span-to-sm': 'col-span-2 sm:col-span-1',
      'span-to-lg': 'col-span-2 lg:col-span-1',
    },
  },
  defaults: { frame: 'card', element: 'static', tone: 'default', value: 'ink', delta: 'delta-flat', span: 'no-span' },
  nested: [
    // The tile that is a link or a button has the focus, or the value of a still tile has it.
    { parent: ':focus-visible', part: 'exact', apply: 'block', utility: '[:focus-visible_&]:block', deep: true },
    { parent: ':has(span:focus)', part: 'exact', apply: 'block', utility: '[span:focus_&]:block', deep: true },
  ],
  // React only. The root has no reset, so the browser's and a host theme's look of a link or a button is taken off here; Vue has its page's reset.
  flags: {
    'reset-link': `m-0 ${FOCUS}`,
    'reset-button': `m-0 appearance-none [font:inherit] tracking-[inherit] normal-case min-h-0 ${FOCUS}`,
    // Not in a strip, where the shadow draws the hairlines.
    flat: 'shadow-none',
  },
}
