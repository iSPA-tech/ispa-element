import type { Recipe } from './types.ts'

const fill = (color: string) => ({ parts: { segment: color, swatch: color } })

export const usageMeterRecipe: Recipe = {
  block: 'ispa-usage-meter',
  root: 'grid gap-2 text-sm text-ink',
  parts: {
    header: { base: 'flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1' },
    label: { base: 'font-medium' },
    used: { base: 'text-ink-muted tabular-nums' },
    track: { base: 'flex h-2 gap-px overflow-hidden rounded-full bg-surface-sunken' },
    segment: { base: 'block h-full shrink-0 origin-left rtl:origin-right expressive:animate-grow-x' },
    legend: { base: 'm-0 flex list-none flex-wrap gap-x-4 gap-y-1 p-0', reset: 'text' },
    'legend-item': { base: 'flex items-center gap-1.5', reset: 'text' },
    swatch: { base: 'size-2.5 shrink-0 rounded-full' },
    'legend-label': { base: 'text-ink-muted' },
    'legend-value': { base: 'tabular-nums' },
    status: { base: 'm-0 flex items-center gap-1.5 font-medium', reset: 'text' },
    note: { base: '' },
    'status-icon': { base: 'size-4 shrink-0' },
  },
  variants: {
    // The colour of one segment and its swatch: asked for once for each segment.
    color: {
      primary: fill('bg-primary'),
      info: fill('bg-info'),
      success: fill('bg-success'),
      warning: fill('bg-warning'),
      danger: fill('bg-danger'),
      neutral: fill('bg-border-strong'),
    },
    // The colour of the words under the bar.
    state: { normal: '', near: { parts: { status: 'text-warning-ink' } }, over: { parts: { status: 'text-danger-ink' } } },
  },
  defaults: { color: 'primary', state: 'normal' },
}
