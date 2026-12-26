import type { Recipe } from './types.ts'

// A tag has no margin of its own: the container sets the space between tags with `gap`. States use the status tokens; palette names are raw
// colours, as on the button, with their own dark values.
export const tagRecipe: Recipe = {
  block: 'ispa-tag',
  root: 'inline-flex max-w-full h-[22px] items-center gap-1 rounded-sm border px-[7px] text-xs/5 whitespace-nowrap',
  parts: {
    label: { base: 'min-w-0 truncate *:inline-block *:align-middle' },
    // after:-inset-1 widens the pointer target to 24px without changing the 16px drawing.
    close: {
      base: 'relative after:absolute after:-inset-1 -me-1 inline-flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-sm transition-colors duration-fast hover:bg-current/15 motion-reduce:transition-none',
      reset: 'button',
    },
    'close-icon': { base: 'size-3' },
  },
  variants: {
    tone: {
      default: 'bg-surface-sunken text-ink border-border',
      success: 'bg-success-soft text-success-ink border-success/25',
      processing: 'bg-info-soft text-info-ink border-info/25',
      warning: 'bg-warning-soft text-warning-ink border-warning/25',
      error: 'bg-danger-soft text-danger-ink border-danger/25',
      // The state names of badge and stat tile, as aliases.
      info: 'bg-info-soft text-info-ink border-info/25',
      danger: 'bg-danger-soft text-danger-ink border-danger/25',
      magenta: 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200 dark:bg-fuchsia-400/10 dark:text-fuchsia-400 dark:border-fuchsia-400/20',
      pink: 'bg-pink-50 text-pink-700 border-pink-200 dark:bg-pink-400/10 dark:text-pink-400 dark:border-pink-400/20',
      red: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-400/10 dark:text-red-400 dark:border-red-400/20',
      volcano: 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-400/10 dark:text-orange-400 dark:border-orange-400/20',
      orange: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-400/10 dark:text-amber-400 dark:border-amber-400/20',
      gold: 'bg-yellow-50 text-yellow-700 border-yellow-200 dark:bg-yellow-400/10 dark:text-yellow-500 dark:border-yellow-400/20',
      yellow: 'bg-yellow-50 text-yellow-700 border-yellow-200 dark:bg-yellow-400/10 dark:text-yellow-500 dark:border-yellow-400/20',
      lime: 'bg-lime-50 text-lime-700 border-lime-200 dark:bg-lime-400/10 dark:text-lime-400 dark:border-lime-400/20',
      green: 'bg-green-50 text-green-700 border-green-200 dark:bg-green-400/10 dark:text-green-400 dark:border-green-400/20',
      cyan: 'bg-cyan-50 text-cyan-700 border-cyan-200 dark:bg-cyan-400/10 dark:text-cyan-400 dark:border-cyan-400/20',
      blue: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-400/10 dark:text-blue-400 dark:border-blue-400/20',
      geekblue: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-400/10 dark:text-indigo-400 dark:border-indigo-400/20',
      purple: 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-400/10 dark:text-purple-400 dark:border-purple-400/20',
      // For a class of the page. `:where` has no specificity, so that class can also set the border.
      none: '[:where(&)]:border-transparent',
    },
  },
  defaults: { tone: 'default' },
  flags: { borderless: 'border-transparent' },
}
