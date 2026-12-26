import type { Recipe, RecipeStyle } from './types.ts'

// At the start the content is indented past the arrow, so it lines up with the title.
// The content padding depends on the look and on the size, so there is one value for each pair. A framed panel has one padding all
// round, a ghost one 12px above and below, a borderless one 4px above and the usual below.
const pad = (content: string): RecipeStyle => ({ parts: { content } })

/** A panel's parts get `open` while that panel is open. */
export const collapseRecipe: Recipe = {
  block: 'ispa-collapse',
  root: 'overflow-hidden rounded-lg text-ink',
  parts: {
    panel: { base: '' },
    header: { base: 'flex cursor-pointer items-center transition-colors duration-fast hover:bg-ink/5 motion-reduce:transition-none' },
    button: { base: 'flex min-w-0 flex-1 cursor-pointer items-center border-0 bg-transparent p-0 text-start text-sm font-medium text-ink -outline-offset-2!', reset: 'button' },
    arrow: {
      base: 'me-3 size-3 shrink-0 transition-transform duration-fast ease-standard motion-reduce:transition-none expressive:duration-base expressive:ease-spring',
    },
    'header-text': { base: 'min-w-0 flex-1' },
    extra: { base: 'ms-auto ps-4 text-sm' },
    'content-wrap': { base: 'expressive:animate-fade-in expressive:[animation-duration:160ms]' },
    content: { base: '' },
  },
  variants: {
    look: {
      framed: {
        root: 'bg-surface-sunken border border-border',
        parts: { panel: 'border-b border-border last:border-b-0', header: 'bg-surface-sunken', 'content-wrap': 'border-t border-border bg-surface' },
      },
      borderless: {
        root: 'bg-surface-sunken',
        parts: { panel: 'border-b border-border last:border-b-0', header: 'bg-surface-sunken', 'content-wrap': 'bg-transparent' },
      },
      ghost: { root: 'bg-transparent', parts: { header: 'bg-transparent', 'content-wrap': 'bg-transparent' } },
    },
    size: {
      xs: { parts: { header: 'px-3 py-2' } },
      base: { parts: { header: 'px-4 py-3' } },
      lg: { parts: { header: 'px-6 py-4' } },
    },
    padding: {
      'framed-xs': pad('p-3 ps-9'),
      'framed-base': pad('p-4 ps-10'),
      'framed-lg': pad('p-6 ps-12'),
      'borderless-xs': pad('ps-9 pe-3 pt-1 pb-3'),
      'borderless-base': pad('ps-10 pe-4 pt-1 pb-4'),
      'borderless-lg': pad('ps-12 pe-6 pt-1 pb-6'),
      'ghost-xs': pad('ps-9 pe-3 py-3'),
      'ghost-base': pad('ps-10 pe-4 py-3'),
      'ghost-lg': pad('ps-12 pe-6 py-3'),
    },
  },
  defaults: { look: 'framed', size: 'base', padding: 'framed-base' },
  flags: {
    open: { parts: { arrow: 'rotate-90' } },
  },
}
