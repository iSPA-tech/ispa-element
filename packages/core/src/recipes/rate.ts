import type { Recipe } from './types.ts'

export const rateRecipe: Recipe = {
  block: 'ispa-rate',
  root: 'inline-flex items-center gap-2 rounded-sm leading-none outline-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus',
  parts: {
    star: { base: 'relative inline-block size-[1em] text-border-strong' },
    back: { base: 'absolute inset-0 size-[1em]' },
    fill: { base: 'absolute inset-y-0 left-0 overflow-hidden text-amber-400' },
    front: { base: 'block size-[1em] max-w-none' },
    // The two hit zones of a star that takes half a score.
    half: { base: 'absolute inset-y-0 left-0 w-1/2' },
    whole: { base: 'absolute inset-y-0 right-0 w-1/2' },
  },
  // How much of one star is filled.
  variants: {
    fill: {
      none: { parts: { fill: 'w-0' } },
      'half-star': { parts: { fill: 'w-1/2' } },
      full: { parts: { fill: 'w-full' } },
    },
  },
  defaults: { fill: 'none' },
  flags: {
    live: { parts: { star: 'cursor-pointer expressive:transition-transform expressive:duration-fast expressive:hover:scale-110' } },
  },
}
