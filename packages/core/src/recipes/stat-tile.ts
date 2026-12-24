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
    'skeleton-block': { base: 'h-7 w-20 rounded-sm bg-surface-sunken animate-pulse motion-reduce:animate-none' },
    row: { base: 'flex flex-wrap items-baseline gap-x-1.5 gap-y-1' },
    value: { base: 'tabular-nums' },
    figure: { base: 'text-2xl font-semibold leading-tight' },
    unit: { base: 'ml-0.5 text-sm font-medium text-ink-muted' },
    final: { base: 'sr-only' },
    suffix: { base: 'text-sm font-medium text-ink-faint tabular-nums' },
    delta: { base: 'inline-flex items-center gap-0.5 rounded-sm px-1 py-px text-xs font-medium tabular-nums' },
    'delta-icon': { base: 'block size-3 shrink-0' },
    meter: { base: 'h-1 overflow-hidden rounded-full bg-border' },
    fill: { base: 'block h-full rounded-full' },
    badge: { base: 'self-start rounded-full px-2 py-px text-xs font-medium' },
    description: { base: 'text-xs leading-5 text-ink-faint' },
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
      default: { parts: { badge: 'bg-surface-sunken text-ink-muted', fill: 'bg-primary' } },
      success: { parts: { badge: 'bg-success-soft text-success-ink', fill: 'bg-primary' } },
      warning: { parts: { dot: 'bg-warning', badge: 'bg-warning-soft text-warning-ink', fill: 'bg-warning' } },
      danger: { parts: { dot: 'bg-danger', badge: 'bg-danger-soft text-danger-ink', fill: 'bg-danger' } },
      info: { parts: { badge: 'bg-info-soft text-info-ink', fill: 'bg-primary' } },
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
  // React only. The root has no reset, so the browser's and a host theme's look of a link or a button is taken off here; Vue has its page's reset.
  flags: {
    'reset-link': `m-0 ${FOCUS}`,
    'reset-button': `m-0 appearance-none [font:inherit] tracking-[inherit] normal-case min-h-0 ${FOCUS}`,
    // Not in a strip, where the shadow draws the hairlines.
    flat: 'shadow-none',
  },
}
