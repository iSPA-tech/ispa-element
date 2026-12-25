import type { Recipe } from './types.ts'

// The base colour is the border token: it shows on the page and on a surface in both themes (the sunken surface equals the page background
// in dark). A lighter band sweeps across it. motion-reduce: the endless sweep never settles under the tokens clamp, so it is switched off,
// and the gradient is removed with it, which leaves a plain block and not a band frozen halfway.
const SHIMMER =
  'bg-border bg-linear-to-r from-transparent via-surface-sunken to-transparent bg-size-[200%_100%] bg-no-repeat animate-shimmer motion-reduce:animate-none motion-reduce:bg-none'

export const skeletonRecipe: Recipe = {
  block: 'ispa-skeleton',
  root: 'flex items-start gap-3',
  parts: {
    label: { base: 'sr-only' },
    avatar: { base: `size-10 shrink-0 rounded-full ${SHIMMER}` },
    blocks: { base: 'flex min-w-0 flex-1 flex-col gap-2.5 py-1' },
    line: { base: `block h-3 w-full rounded-sm ${SHIMMER}` },
    // The last of several lines is shorter.
    'line-end': { base: `block h-3 w-3/5 rounded-sm ${SHIMMER}` },
  },
  variants: {},
  defaults: {},
}
