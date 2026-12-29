import type { Recipe } from './types.ts'

export const progressRecipe: Recipe = {
  block: 'ispa-progress',
  root: 'flex items-center gap-2',
  parts: {
    track: { base: 'min-w-0 flex-1 overflow-hidden rounded-full bg-track forced-colors:border forced-colors:border-[CanvasText]' },
    // As wide as the track and slid back by `--gap`, the part not done; RTL slides the other way.
    bar: { base: 'h-full w-full rounded-full -translate-x-(--gap) rtl:translate-x-(--gap) transition-[translate] duration-slow ease-smooth motion-reduce:transition-none' },
    info: { base: 'min-w-10 shrink-0 text-right text-sm text-ink-muted tabular-nums' },
  },
  variants: {
    tone: {
      primary: { parts: { bar: 'bg-primary-mark forced-colors:bg-[Highlight]' } },
      success: { parts: { bar: 'bg-success-mark forced-colors:bg-[Highlight]' } },
      warning: { parts: { bar: 'bg-warning-mark forced-colors:bg-[Highlight]' } },
      danger: { parts: { bar: 'bg-danger-mark forced-colors:bg-[Highlight]' } },
      info: { parts: { bar: 'bg-info-mark forced-colors:bg-[Highlight]' } },
    },
    size: { default: { parts: { track: 'h-2' } }, small: { parts: { track: 'h-1.5' } } },
  },
  defaults: { tone: 'primary', size: 'default' },
  // A failed bar says so with an icon too, not by colour only.
  flags: { failed: { parts: { info: 'inline-flex items-center justify-end gap-1 text-danger-ink' } } },
}

export const progressRingRecipe: Recipe = {
  block: 'ispa-progress-ring',
  root: 'relative inline-grid place-items-center',
  parts: {
    svg: { base: 'size-full -rotate-90' },
    track: { base: 'fill-none stroke-track' },
    bar: { base: 'fill-none transition-[stroke-dashoffset] duration-slow ease-smooth motion-reduce:transition-none' },
    info: { base: 'absolute font-medium text-ink tabular-nums' },
  },
  variants: {
    tone: {
      primary: { parts: { bar: 'stroke-primary-mark' } },
      success: { parts: { bar: 'stroke-success-mark' } },
      warning: { parts: { bar: 'stroke-warning-mark' } },
      danger: { parts: { bar: 'stroke-danger-mark' } },
      info: { parts: { bar: 'stroke-info-mark' } },
    },
    size: { default: { root: 'size-30', parts: { info: 'text-xl' } }, small: { root: 'size-20', parts: { info: 'text-sm' } } },
  },
  defaults: { tone: 'primary', size: 'default' },
  flags: { failed: { parts: { info: 'flex flex-col items-center text-danger-ink' } } },
}
