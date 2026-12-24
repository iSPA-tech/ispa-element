import type { Recipe } from './types.ts'

// Panel padding 20px 24px, radius 8px, header margin-bottom 8px, title 16px/600 with line height 1.5, body 14px/1.5715, footer margin-top
// 12px with 8px between buttons, close button 22px at 17px from the top and the end edge, 100px from the top unless centered, 24px
// below. The dark area is black at 45%, in both themes. The width is the page's: 520px is the usual one.
export const modalRecipe: Recipe = {
  block: 'ispa-modal',
  root: 'fixed inset-0 m-0 size-full max-h-none max-w-none overflow-hidden border-0 bg-black/45 p-0 text-ink open:animate-fade-in expressive:open:[animation-duration:200ms]',
  parts: {
    wrap: { base: 'h-full overflow-y-auto' },
    layout: { base: 'flex min-h-full justify-center' },
    panel: { base: 'relative min-w-0 bg-surface px-6 py-5 text-sm leading-[1.5715] text-ink shadow-lg expressive:animate-pop-in expressive:[animation-duration:220ms]' },
    header: { base: 'mb-2 shrink-0' },
    title: { base: 'm-0 text-base leading-normal font-semibold wrap-break-word text-ink', reset: 'text' },
    body: { base: 'wrap-break-word' },
    footer: { base: 'mt-3 flex shrink-0 justify-end gap-2' },
    close: {
      base: 'absolute end-[17px] top-[17px] flex size-[22px] items-center justify-center rounded-sm text-ink-muted transition-colors duration-fast ease-standard hover:bg-surface-sunken hover:text-ink motion-reduce:transition-none',
      reset: 'button',
    },
    'close-icon': { base: 'size-4' },
  },
  variants: {
    placement: {
      top: { parts: { layout: 'items-start px-4 pt-[100px] pb-6', panel: 'max-w-[calc(100vw-32px)] rounded-lg' } },
      centered: { parts: { layout: 'items-center px-4 py-6', panel: 'max-w-[calc(100vw-32px)] rounded-lg' } },
      // As high as the viewport and without a side margin, so the body can scroll by itself.
      fullscreen: { parts: { layout: 'h-full items-stretch', panel: 'flex h-full w-screen max-w-none flex-col rounded-none', body: 'min-h-0 flex-1 overflow-y-scroll' } },
    },
  },
  defaults: { placement: 'top' },
}
