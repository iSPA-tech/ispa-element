import type { Recipe } from './types.ts'

export const cardRecipe: Recipe = {
  block: 'ispa-card',
  root: 'rounded-lg bg-surface text-ink expressive:transition-transform expressive:duration-fast expressive:ease-smooth expressive:hover:-translate-y-0.5 depth:rounded-(--radius-card-x) depth:shadow-soft',
  parts: {
    head: { base: 'flex items-center border-b border-border' },
    title: { base: 'line-clamp-2 min-w-0 flex-1 py-1 font-semibold wrap-break-word' },
    extra: { base: 'ms-auto ps-4 text-sm font-normal' },
    body: { base: '' },
  },
  // The bar is at least 56px (38px small) with 24px (12px) at the sides, the title is 16px semibold (14px), the body has 24px (12px) of padding.
  variants: {
    size: {
      default: { parts: { head: 'min-h-14 px-6', title: 'text-base', body: 'p-6' } },
      small: { parts: { head: 'min-h-[38px] px-3', title: 'text-sm', body: 'p-3' } },
    },
  },
  defaults: { size: 'default' },
  flags: { bordered: 'border border-border' },
}
