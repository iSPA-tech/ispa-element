import type { Recipe } from './types.ts'

// The white outline needs `!`: the focus rule of a reset button is written after the utilities.
const ROUND =
  'absolute z-10 grid size-10 place-items-center rounded-full bg-black/50 text-white hover:bg-black/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white!'
const round = (place: string) => ({ base: `${ROUND} ${place}`, reset: 'button' as const })

export const lightboxRecipe: Recipe = {
  block: 'ispa-lightbox',
  root: '',
  parts: {
    grid: { base: 'grid gap-3' },
    thumbnail: {
      base: 'm-0 block overflow-hidden rounded-lg border-0 bg-surface-sunken p-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus',
    },
    thumb: { base: 'm-0 block size-full max-w-full border-0 p-0 object-cover' },
    dialog: { base: 'fixed inset-0 m-0 size-full max-h-none max-w-none border-0 bg-transparent p-0 text-white backdrop:bg-black/85 expressive:animate-pop-in' },
    mask: { base: 'relative flex size-full flex-col items-center justify-center gap-3 p-4' },
    close: round('top-4 end-4'),
    zoom: round('top-4 start-4'),
    previous: round('top-1/2 left-4 -translate-y-1/2'),
    next: round('top-1/2 right-4 -translate-y-1/2'),
    icon: { base: 'block size-5' },
    stage: { base: 'relative flex min-h-12 min-w-12 max-h-[80vh] max-w-full items-center justify-center overflow-hidden' },
    image: {
      base: 'm-0 block max-h-[80vh] max-w-full select-none border-0 p-0 object-contain expressive:animate-fade-in expressive:transition-[scale] expressive:duration-base expressive:ease-smooth',
    },
    spinner: { base: 'absolute size-8 rounded-full border-2 border-current border-r-transparent animate-spin motion-reduce:animate-none' },
    error: { base: 'm-0 px-3 text-center text-sm', reset: 'text' },
    info: { base: 'flex flex-col items-center gap-3' },
    caption: { base: 'm-0 text-center text-sm', reset: 'text' },
    counter: { base: 'm-0 text-xs text-white/70', reset: 'text' },
  },
  variants: {
    columns: {
      'cols-2': { parts: { grid: 'grid-cols-2' } },
      'cols-3': { parts: { grid: 'grid-cols-2 sm:grid-cols-3' } },
      'cols-4': { parts: { grid: 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4' } },
    },
    zoom: {
      // Fitted, the page's vertical pan stays; zoomed, every drag moves the picture.
      fit: { parts: { stage: 'touch-pan-y', image: 'cursor-zoom-in' } },
      zoomed: { parts: { stage: 'touch-none', image: 'cursor-zoom-out' } },
    },
  },
  defaults: { columns: 'cols-3', zoom: 'fit' },
}
