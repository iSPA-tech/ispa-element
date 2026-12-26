import type { Recipe } from './types.ts'

export const chipGroupRecipe: Recipe = {
  block: 'ispa-chip-group',
  root: 'm-0 min-w-0 border-0 p-0',
  parts: {
    legend: { base: 'mb-2 p-0 text-sm font-medium text-ink', reset: 'text' },
    list: { base: 'flex' },
  },
  variants: {
    size: {
      base: { parts: { list: 'gap-2' } },
      sm: { parts: { list: 'gap-x-2' } },
    },
    rows: {
      wrap: { parts: { list: 'flex-wrap' } },
      scroll: { parts: { list: 'snap-x snap-proximity flex-nowrap overflow-x-auto py-1' } },
    },
  },
  defaults: { size: 'base', rows: 'wrap' },
  flags: { 'label-hidden': { parts: { legend: 'sr-only' } } },
}

// One chip: a label around a native radio or checkbox that only a screen reader sees, and the face that shows its state.
// The colour of the ring is a variable: the compiled CSS cannot join a ring and a colour that two classes set.
export const chipGroupItemRecipe: Recipe = {
  block: 'ispa-chip-group-item',
  root: 'relative inline-flex shrink-0 snap-start cursor-pointer has-disabled:cursor-not-allowed',
  parts: {
    input: { base: 'sr-only', reset: 'input' },
    face: {
      base: 'inline-flex items-center gap-1.5 rounded-full bg-surface text-sm text-ink inset-ring inset-ring-(--chip-ring) [--chip-ring:var(--color-border-strong)] transition-colors duration-fast ease-standard motion-reduce:transition-none',
    },
    tick: { base: 'hidden size-4 shrink-0' },
    label: { base: '' },
    count: { base: 'text-xs tabular-nums text-ink-muted' },
  },
  variants: {
    size: {
      // 32px with a pointer, 44px under a finger.
      base: { parts: { face: 'min-h-(--control-h) px-3 pointer-coarse:min-h-11 pointer-coarse:px-4' } },
      sm: { root: 'py-1', parts: { face: 'min-h-(--control-h-sm) px-2.5 pointer-coarse:min-h-9 pointer-coarse:px-3' } },
    },
  },
  defaults: { size: 'base' },
  // In the order in which they win.
  nested: [
    {
      parent: ':has(:checked)',
      part: 'face',
      apply: 'bg-primary text-on-primary [--chip-ring:var(--color-primary)]',
      utility: 'peer-checked:bg-primary peer-checked:text-on-primary peer-checked:[--chip-ring:var(--color-primary)]',
    },
    {
      parent: ':has(:focus-visible)',
      part: 'face',
      apply: 'outline-2 outline-offset-2 outline-focus',
      utility: 'peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus',
    },
    { parent: ':has(:enabled:not(:checked))', part: 'face', apply: 'hover:[--chip-ring:var(--color-ink-faint)]', utility: 'peer-enabled:peer-not-checked:hover:[--chip-ring:var(--color-ink-faint)]' },
    { parent: ':has(:disabled)', part: 'face', apply: 'opacity-50', utility: 'peer-disabled:opacity-50' },
    { parent: ':has(:checked)', part: 'tick', apply: 'block', utility: 'group-has-checked/chip:block', deep: true },
    { parent: ':has(:checked)', part: 'count', apply: 'text-on-primary', utility: 'group-has-checked/chip:text-on-primary', deep: true },
  ],
}
