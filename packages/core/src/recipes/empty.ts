import type { Recipe } from './types.ts'

export const emptyRecipe: Recipe = {
  block: 'ispa-empty',
  root: 'mx-2 flex flex-col items-center text-center expressive:animate-pop-in expressive:[animation-duration:240ms]',
  parts: {
    // The circle sits at the bottom of the image area, next to the title it belongs to.
    image: { base: 'mb-2 grid content-end justify-items-center' },
    // The ring keeps an edge where the sunken surface equals the page background (dark theme).
    circle: { base: 'grid place-items-center rounded-full bg-surface-sunken text-ink-faint inset-ring inset-ring-border' },
    title: { base: 'text-sm leading-[22px] font-medium text-ink', reset: 'text' },
    description: { base: 'max-w-prose text-sm leading-[22px] text-ink-muted', reset: 'text' },
    action: { base: 'mt-4' },
  },
  variants: {
    look: {
      default: { parts: { image: 'h-[100px]', circle: 'size-12' } },
      simple: { parts: { image: 'h-10', circle: 'size-10' } },
    },
  },
  defaults: { look: 'default' },
}
