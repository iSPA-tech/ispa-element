import type { Recipe } from './types.ts'

export const breadcrumbRecipe: Recipe = {
  block: 'ispa-breadcrumb',
  root: 'text-sm text-ink-muted',
  parts: {
    list: { base: 'm-0 flex list-none flex-wrap items-center gap-x-2 gap-y-1 p-0' },
    item: { base: 'm-0 flex min-w-0 items-center gap-x-2 p-0' },
    current: { base: 'max-w-full truncate font-medium text-ink max-sm:max-w-[16rem]' },
    // An anchor, or a button when a crumb only has a click handler.
    link: {
      base: 'max-w-full cursor-pointer truncate max-sm:max-w-[16rem] rounded-sm no-underline hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus',
      reset: 'button',
    },
    separator: { base: 'shrink-0 text-ink-faint' },
    chevron: { base: 'block size-4' },
  },
  variants: {},
  defaults: {},
}
