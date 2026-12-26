import type { Recipe } from './types.ts'

export const badgeRecipe: Recipe = {
  block: 'ispa-badge',
  root: 'relative inline-flex items-center rounded-full border font-medium',
  parts: {
    dot: { base: '-ml-0.5 mr-1.5' },
    // after:-inset-1 widens the pointer target to 24px without changing the 16px drawing.
    remove: {
      base: 'relative ml-0.5 inline-flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-full hover:bg-current/15 after:absolute after:-inset-1',
      reset: 'button',
    },
    'remove-icon': { base: 'size-2' },
  },
  variants: {
    variant: {
      default: 'bg-surface border-border-strong text-ink',
      // Bordered, so it keeps an edge where the sunken surface equals the page background (dark theme).
      secondary: 'bg-surface-sunken border-border text-ink',
      primary: 'bg-primary-soft border-transparent text-primary-ink',
      success: 'bg-success-soft border-transparent text-success-ink',
      warning: 'bg-warning-soft border-transparent text-warning-ink',
      danger: 'bg-danger-soft border-transparent text-danger-ink',
      info: 'bg-info-soft border-transparent text-info-ink',
      // The state names of tag and timeline, as aliases.
      processing: 'bg-info-soft border-transparent text-info-ink',
      error: 'bg-danger-soft border-transparent text-danger-ink',
      // For a class of the page. `:where` has no specificity, so that class can also set the border.
      none: '[:where(&)]:border-transparent',
    },
    // Paddings and text sizes are the 0.x ones.
    size: {
      sm: 'px-2 py-0 text-sm',
      md: 'px-3 py-0.5 text-sm',
      lg: 'px-4 py-1 text-base',
    },
  },
  defaults: { variant: 'default', size: 'md' },
  flags: {
    dismissible: { root: 'pr-1' },
    // One of the two: a large badge has the larger dot.
    dot: { root: 'pl-2', parts: { dot: 'size-2' } },
    'dot-lg': { root: 'pl-2.5', parts: { dot: 'size-2.5' } },
  },
}
