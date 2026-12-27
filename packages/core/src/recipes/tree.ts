import type { Recipe } from './types.ts'

export const treeRecipe: Recipe = {
  block: 'ispa-tree',
  root: '',
  // Stands in for the tree while there are no nodes.
  parts: { empty: { base: 'px-1 py-2 text-sm text-ink-muted' } },
  variants: {},
  defaults: {},
}

const title = (utilities: string) => ({ parts: { title: utilities } })

export const treeNodeRecipe: Recipe = {
  block: 'ispa-tree-node',
  root: 'flex min-h-6 items-center rounded-md text-sm text-ink outline-0 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus',
  parts: {
    indent: { base: 'ml-3 w-3 shrink-0 self-stretch' },
    switcher: { base: 'flex size-6 shrink-0 items-center justify-center text-ink-faint' },
    loading: { base: 'size-3.5 animate-spin motion-reduce:animate-none' },
    chevron: { base: 'size-3.5 transition-transform duration-fast motion-reduce:transition-none' },
    // The box is 16px; its `after` makes the target 24px.
    checkbox: { base: 'relative mr-1.5 flex size-4 shrink-0 items-center justify-center rounded-sm after:absolute after:-inset-1' },
    mark: { base: 'size-3' },
    title: { base: 'min-w-0 break-words rounded-md px-1 py-0.5', reset: 'text' },
    'load-error': { base: 'ms-2 flex min-w-0 flex-wrap items-center gap-x-2 text-danger-ink' },
    retry: { base: 'min-h-6 cursor-pointer rounded-sm border-0 bg-transparent p-0 font-medium underline', reset: 'button' },
  },
  variants: {},
  defaults: {},
  // The order matters: a selected block row keeps its colours when it is also disabled.
  flags: {
    inline: 'w-fit max-w-full',
    block: 'w-full min-h-8',
    'block-idle': 'hover:bg-surface-hover',
    enabled: 'cursor-pointer',
    disabled: { root: 'cursor-not-allowed text-ink-faint', parts: { checkbox: 'opacity-50' } },
    'block-selected': 'bg-primary-soft text-primary-ink',
    selected: title('bg-primary-soft text-primary-ink'),
    hoverable: title('hover:bg-surface-hover'),
    lines: { parts: { indent: 'border-l border-border' } },
    open: { parts: { chevron: 'rotate-90' } },
    ticked: { parts: { checkbox: 'inset-ring bg-primary text-on-primary inset-ring-primary' } },
    unticked: { parts: { checkbox: 'inset-ring inset-ring-border-strong' } },
  },
}

/** The flags of one row. `ticked` is for a checked or half checked node. */
export function treeNodeFlags(state: { block: boolean; selected: boolean; disabled: boolean; lines: boolean; ticked: boolean; open: boolean }): Record<string, boolean> {
  const { block, selected, disabled, lines, ticked, open } = state
  return {
    inline: !block,
    block,
    'block-idle': block && !selected,
    enabled: !disabled,
    disabled,
    'block-selected': block && selected,
    selected: !block && selected,
    hoverable: !block && !disabled,
    lines,
    open,
    ticked,
    unticked: !ticked,
  }
}
