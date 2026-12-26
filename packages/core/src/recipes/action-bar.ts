import type { Recipe } from './types.ts'

export const actionBarRecipe: Recipe = {
  block: 'ispa-action-bar',
  root: 'fixed inset-x-4 bottom-[calc(1rem+var(--ispa-banner-bottom,0px))] z-(--z-bar) mx-auto max-w-2xl pb-[env(safe-area-inset-bottom)] expressive:animate-pop-in',
  parts: {
    panel: { base: 'flex flex-wrap items-center justify-between gap-3 rounded-xl bg-surface p-3 text-sm text-ink shadow-lg inset-ring inset-ring-border-strong' },
    message: { base: 'm-0 min-w-0 grow basis-48 font-medium', reset: 'text' },
    actions: { base: 'flex shrink-0 flex-wrap items-center gap-2' },
  },
  variants: {},
  defaults: {},
}
