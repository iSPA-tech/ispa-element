import type { Recipe } from './types.ts'

export const progressRecipe: Recipe = {
  block: 'ispa-progress',
  root: 'flex items-center gap-2',
  parts: {
    track: { base: 'min-w-0 flex-1 overflow-hidden rounded-full bg-border' },
    // As wide as the track and slid back by `--gap`, the part not done; RTL slides the other way.
    bar: { base: 'h-full w-full rounded-full -translate-x-(--gap) rtl:translate-x-(--gap) transition-[translate] duration-slow ease-smooth motion-reduce:transition-none' },
    info: { base: 'w-10 shrink-0 text-right text-sm text-ink-muted tabular-nums' },
  },
  variants: {
    tone: {
      primary: { parts: { bar: 'bg-primary' } },
      success: { parts: { bar: 'bg-success' } },
      warning: { parts: { bar: 'bg-warning' } },
      danger: { parts: { bar: 'bg-danger' } },
      info: { parts: { bar: 'bg-info' } },
    },
    size: { default: { parts: { track: 'h-2' } }, small: { parts: { track: 'h-1.5' } } },
  },
  defaults: { tone: 'primary', size: 'default' },
}

export const progressRingRecipe: Recipe = {
  block: 'ispa-progress-ring',
  root: 'relative inline-grid place-items-center',
  parts: {
    svg: { base: 'size-full -rotate-90' },
    track: { base: 'fill-none stroke-border' },
    bar: { base: 'fill-none transition-[stroke-dashoffset] duration-slow ease-smooth motion-reduce:transition-none' },
    info: { base: 'absolute font-medium text-ink tabular-nums' },
  },
  variants: {
    tone: {
      primary: { parts: { bar: 'stroke-primary' } },
      success: { parts: { bar: 'stroke-success' } },
      warning: { parts: { bar: 'stroke-warning' } },
      danger: { parts: { bar: 'stroke-danger' } },
      info: { parts: { bar: 'stroke-info' } },
    },
    size: { default: { root: 'size-30', parts: { info: 'text-xl' } }, small: { root: 'size-20', parts: { info: 'text-sm' } } },
  },
  defaults: { tone: 'primary', size: 'default' },
}
