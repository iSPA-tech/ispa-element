import type { Recipe } from './types.ts'

export const alertRecipe: Recipe = {
  block: 'ispa-alert',
  root: 'rounded-md',
  parts: {
    row: { base: 'flex' },
    icon: { base: 'shrink-0' },
    body: { base: 'min-w-0' },
    title: { base: 'm-0 p-0 text-base leading-6 font-medium', reset: 'text' },
    message: { base: 'text-sm leading-[22px]' },
    action: { base: 'ml-auto shrink-0 pl-3' },
    end: { base: 'pl-3' },
    pull: { base: '-mx-1.5 -my-1.5' },
    dismiss: { base: 'inline-flex cursor-pointer rounded-md p-1.5 hover:bg-current/10', reset: 'button' },
    'dismiss-icon': { base: 'size-5' },
  },
  variants: {
    // The border colour shows only with `accent`, which gives the border its width.
    tone: {
      // The inset ring keeps a visible edge where the sunken surface equals the page background (dark theme).
      default: 'bg-surface-sunken text-ink inset-ring inset-ring-border border-border-strong',
      info: 'bg-info-soft text-info-ink border-info',
      success: 'bg-success-soft text-success-ink border-success',
      warning: 'bg-warning-soft text-warning-ink border-warning',
      danger: 'bg-danger-soft text-danger-ink border-danger',
      // For a class of the page.
      none: '',
    },
    // A title makes the large box: 24px icon, 16px heading.
    layout: {
      plain: { root: 'px-[13px] py-[9px]', parts: { row: 'items-center', icon: 'size-4' } },
      rich: { root: 'px-[25px] py-[17px]', parts: { row: 'items-start', icon: 'mt-0.5 size-5', message: 'mt-2' } },
    },
  },
  defaults: { tone: 'default', layout: 'plain' },
  flags: {
    accent: 'rounded-l-none border-l-4',
    // The body stands off the icon, when there is one.
    beside: { parts: { body: 'ml-2' } },
    'beside-rich': { parts: { body: 'ml-3' } },
    // With an action the text keeps 12rem and the action wraps under it instead of squeezing it.
    acting: { parts: { row: 'flex-wrap gap-y-2', body: 'grow basis-48' } },
    // Without an action the dismiss button takes the free space before it.
    pushed: { parts: { end: 'ml-auto' } },
  },
}
