import type { Recipe } from './types.ts'

export const rateRecipe: Recipe = {
  block: 'ispa-rate',
  root: 'inline-flex items-center gap-2 rounded-sm leading-none outline-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus',
  parts: {
    star: { base: 'relative inline-block size-[1em] text-ink-faint' },
    // An outline, so an empty star differs from a filled one by more than its colour.
    back: { base: 'absolute inset-0 size-[1em] fill-none stroke-current stroke-[1.5]' },
    fill: { base: 'absolute inset-y-0 left-0 overflow-hidden text-amber-400' },
    front: { base: 'block size-[1em] max-w-none' },
    // The two hit zones of a star that takes half a score.
    half: { base: 'absolute -inset-y-1 -left-1 w-[calc(50%+4px)] pointer-coarse:-inset-y-3' },
    whole: { base: 'absolute -inset-y-1 -right-1 w-[calc(50%+4px)] pointer-coarse:-inset-y-3' },
    // Plain HTML: each star, or each half, is a label with a native radio that only a screen reader sees.
    input: { base: 'sr-only', reset: 'input' },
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
    live: { parts: { star: 'cursor-pointer before:absolute before:-inset-1 pointer-coarse:before:-inset-y-3 expressive:transition-transform expressive:duration-fast expressive:hover:scale-110' } },
  },
  // Of the native radios only: with a script the framework sets the fill. The stars up to the chosen one are filled; while the pointer is over the row, the stars up to it. A half fills half of its star.
  states: [
    { selector: ':has(:focus-visible)', styles: { '': 'outline-2 outline-offset-2 outline-focus' } },
    { part: 'star', selector: ':is(:has(:checked), :has(~ .ispa-rate__star :checked)) > .ispa-rate__fill', styles: { '': 'w-full' } },
    { part: 'star', selector: ':has(> .ispa-rate__half :checked) > .ispa-rate__fill', styles: { '': 'w-1/2' } },
    { selector: ':has(input):has(.ispa-rate__star--live:hover) > .ispa-rate__star > .ispa-rate__fill', styles: { '': 'w-0' } },
    { selector: ':has(input) > .ispa-rate__star:is(:hover, :has(~ .ispa-rate__star--live:hover)) > .ispa-rate__fill', styles: { live: 'w-full' } },
    { selector: ':has(input) > .ispa-rate__star:has(> .ispa-rate__half:hover) > .ispa-rate__fill', styles: { live: 'w-1/2' } },
  ],
}
