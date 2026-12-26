import type { Recipe } from './types.ts'

export const resultRecipe: Recipe = {
  block: 'ispa-result',
  root: 'flex flex-col items-center px-6 py-10 text-center',
  parts: {
    icon: { base: 'mb-4' },
    // A 24px icon at its intended weight, in a tinted circle.
    'icon-svg': { base: 'block size-14 rounded-full p-4' },
    title: { base: 'm-0 text-2xl font-semibold text-ink', reset: 'text' },
    subtitle: { base: 'mt-2 max-w-prose text-sm text-ink-muted', reset: 'text' },
    extra: { base: 'mt-6 flex flex-wrap justify-center gap-2' },
    // The ring keeps an edge where the sunken surface equals the page background (dark theme).
    content: { base: 'mt-6 w-full max-w-2xl rounded-lg bg-surface-sunken p-4 text-left text-sm text-ink inset-ring inset-ring-border' },
  },
  variants: {
    status: {
      success: { parts: { icon: 'text-success-mark', 'icon-svg': 'bg-success-soft' } },
      error: { parts: { icon: 'text-danger-mark', 'icon-svg': 'bg-danger-soft' } },
      warning: { parts: { icon: 'text-warning-mark', 'icon-svg': 'bg-warning-soft' } },
      info: { parts: { icon: 'text-info-mark', 'icon-svg': 'bg-info-soft' } },
    },
  },
  defaults: { status: 'info' },
}
