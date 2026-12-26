import type { Recipe } from './types.ts'

export const attentionStripRecipe: Recipe = {
  block: 'ispa-attention-strip',
  root: 'overflow-hidden rounded-xl border border-border bg-surface',
  parts: {
    header: { base: 'flex items-center gap-2 border-b border-border px-4 py-2.5 text-sm font-semibold text-ink' },
    title: { base: '' },
    total: { base: 'rounded-full bg-warning-soft px-2 text-xs font-medium tabular-nums text-warning-ink' },
    list: { base: 'divide-y divide-border' },
    row: { base: 'grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 px-4 py-3 sm:grid-cols-[auto_minmax(0,1fr)_auto]' },
    count: { base: 'grid h-7 min-w-7 place-items-center rounded-lg px-1.5 text-sm font-semibold tabular-nums' },
    body: { base: 'min-w-0' },
    label: { base: 'text-sm font-medium text-ink' },
    description: { base: 'mt-0.5 text-xs leading-5 text-ink-muted' },
    action: {
      // Below `sm` the action sits under the text, 40px high, so the text keeps its line length.
      base: 'inline-flex h-7 items-center whitespace-nowrap rounded-md px-2.5 text-xs font-semibold no-underline max-sm:col-start-2 max-sm:h-10 max-sm:justify-self-start',
      reset: 'button',
    },
    more: {
      base: 'flex min-h-10 w-full cursor-pointer items-center justify-center border-t border-border text-xs font-semibold text-ink-muted hover:bg-surface-hover hover:text-ink focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus',
      reset: 'button',
    },
  },
  variants: {
    tone: {
      warning: { parts: { count: 'bg-warning-soft text-warning-ink' } },
      danger: { parts: { count: 'bg-danger-soft text-danger-ink' } },
    },
    look: {
      secondary: { parts: { action: 'border border-border-strong bg-surface text-ink hover:bg-surface-hover' } },
      primary: { parts: { action: 'bg-primary text-on-primary hover:bg-primary-hover' } },
    },
  },
  defaults: { tone: 'warning', look: 'secondary' },
  flags: {
    // React only, where the action can be a button, also a disabled one.
    pressable: { parts: { action: 'cursor-pointer disabled:cursor-not-allowed disabled:opacity-40' } },
  },
}
