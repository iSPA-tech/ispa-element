import type { Recipe } from './types.ts'

// Under 28rem the steps stack: the connector runs down from the icon instead of across.
export const stepsRecipe: Recipe = {
  block: 'ispa-steps',
  root: '@container',
  parts: { list: { base: 'm-0 flex list-none p-0 @max-[28rem]:flex-col' } },
  variants: {},
  defaults: {},
}

const STACKED = '@max-[28rem]:ml-[calc(var(--spacing)*4-0.5px)]'

export const stepRecipe: Recipe = {
  block: 'ispa-step',
  root: 'relative m-0 flex min-w-0 flex-1 list-none flex-col p-0 last:flex-none',
  parts: {
    head: { base: 'flex items-center gap-2' },
    icon: { base: 'flex shrink-0 items-center justify-center rounded-full font-semibold tabular-nums' },
    mark: { base: 'size-4' },
    title: { base: 'min-w-0 text-sm @max-[28rem]:flex-1' },
    status: { base: 'sr-only' },
    subtitle: { base: 'ml-2 text-xs font-normal text-ink-faint' },
    connector: { base: 'mx-2 h-px min-w-6 flex-1 @max-[28rem]:hidden' },
    // Stacked: the body is the connector down to the next icon, and holds the description.
    description: {
      base: 'text-xs text-ink-muted @min-[28rem]:empty:hidden @max-[28rem]:block @max-[28rem]:min-h-4 @max-[28rem]:border-l @max-[28rem]:pb-3 @max-[28rem]:pl-6',
    },
  },
  variants: {
    status: {
      wait: { parts: { icon: 'bg-surface text-ink-faint inset-ring-1 inset-ring-border-strong', title: 'text-ink-muted', connector: 'bg-border', description: '@max-[28rem]:border-border' } },
      process: { parts: { icon: 'bg-primary text-on-primary inset-ring-1 inset-ring-primary', title: 'font-semibold text-ink', connector: 'bg-border', description: '@max-[28rem]:border-border' } },
      finish: { parts: { icon: 'bg-surface text-primary-ink inset-ring-1 inset-ring-primary', title: 'text-ink', connector: 'bg-primary', description: '@max-[28rem]:border-primary' } },
      error: { parts: { icon: 'bg-surface text-danger-ink inset-ring-1 inset-ring-danger', title: 'text-danger-ink', connector: 'bg-border', description: '@max-[28rem]:border-border' } },
    },
    size: {
      default: { parts: { icon: 'size-8 text-sm', description: `ml-10 ${STACKED}` } },
      small: { parts: { icon: 'size-6 text-xs', description: `ml-8 ${STACKED}` } },
    },
  },
  defaults: { status: 'wait', size: 'default' },
  // A step holds text only, so no other step is inside it.
  nested: [
    { parent: ':last-child', part: 'connector', apply: 'hidden', utility: 'group-last/step:hidden', deep: true },
    { parent: ':last-child', part: 'description', apply: '@max-[28rem]:border-transparent', utility: 'group-last/step:@max-[28rem]:border-transparent', deep: true },
  ],
}
