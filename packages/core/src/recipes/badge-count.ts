import type { Recipe } from './types.ts'

// On the corner of the wrapped element, with a ring in the surface colour so it reads on any content.
const CORNER = 'absolute top-0 right-0 translate-x-1/2 -translate-y-1/2 ring-1 ring-surface'

export const badgeCountRecipe: Recipe = {
  block: 'ispa-badge-count',
  root: 'inline-flex align-middle',
  parts: {
    status: { base: 'size-1.5 shrink-0 rounded-full' },
    text: { base: 'text-sm text-ink' },
    dot: { base: 'size-1.5 rounded-full bg-danger-mark' },
    count: { base: 'inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-danger px-1.5 text-xs font-medium text-white tabular-nums' },
    // What a screen reader hears in place of the number or the dot.
    label: { base: 'sr-only' },
  },
  variants: {
    kind: {
      corner: 'relative',
      inline: 'items-center gap-2',
    },
    status: {
      default: { parts: { status: 'bg-ink-faint' } },
      success: { parts: { status: 'bg-success-mark' } },
      processing: { parts: { status: 'bg-info-mark' } },
      error: { parts: { status: 'bg-danger-mark' } },
      warning: { parts: { status: 'bg-warning-mark' } },
      info: { parts: { status: 'bg-info-mark' } },
      danger: { parts: { status: 'bg-danger-mark' } },
    },
  },
  defaults: { kind: 'corner', status: 'default' },
  flags: {
    wraps: { parts: { dot: CORNER, count: CORNER } },
  },
}
