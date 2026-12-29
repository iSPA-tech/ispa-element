import type { Recipe } from './types.ts'

// The same close button as the drawer's (the two recipes are read on their own).
const CLOSE_BOX =
  'flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-ink-muted transition-colors duration-fast ease-standard hover:bg-surface-hover hover:text-ink motion-reduce:transition-none ' +
  // A finger gets a larger target than the box that is drawn.
  'pointer-coarse:after:absolute pointer-coarse:after:-inset-1.5'

// Panel padding 24px, radius 12px, header margin-bottom 8px, title 16px/600 with line height 1.5, body 14px/1.5715, footer margin-top
// 12px with 8px between buttons, close button 32px, 16px from the end edge and level with the title, 100px from the top unless centered, 24px
// below. The dark area is the strong shade. The width is the page's: 520px is the usual one.
export const modalRecipe: Recipe = {
  block: 'ispa-modal',
  root: 'fixed inset-0 m-0 size-full max-h-none max-w-none overflow-hidden border-0 bg-shade-strong p-0 text-ink transition-[opacity,overlay,display] duration-base transition-discrete not-open:pointer-events-none not-open:opacity-0 motion-reduce:transition-none starting:open:opacity-0',
  parts: {
    wrap: { base: 'h-full overflow-y-auto' },
    layout: { base: 'flex min-h-full justify-center' },
    panel: { base: 'relative min-w-0 bg-surface p-6 text-sm leading-[1.5715] text-ink shadow-lg inset-ring inset-ring-border forced-colors:border forced-colors:border-[CanvasText] expressive:animate-pop-in expressive:[animation-duration:220ms]' },
    header: { base: 'mb-2 shrink-0 pe-8' },
    title: { base: 'm-0 text-base leading-normal font-semibold wrap-break-word text-ink', reset: 'text' },
    body: { base: 'wrap-break-word' },
    footer: { base: 'mt-3 flex shrink-0 justify-end gap-2' },
    close: {
      base: `absolute end-4 top-5 ${CLOSE_BOX} disabled:cursor-not-allowed disabled:opacity-40`,
      reset: 'button',
    },
    'close-icon': { base: 'size-4' },
  },
  variants: {
    placement: {
      top: { parts: { layout: 'items-start px-4 pt-[100px] pb-6', panel: 'max-w-[calc(100vw-32px)] rounded-xl' } },
      centered: { parts: { layout: 'items-center px-4 py-6', panel: 'max-w-[calc(100vw-32px)] rounded-xl' } },
      // As high as the viewport and without a side margin, so the body can scroll by itself.
      fullscreen: { parts: { layout: 'h-full items-stretch', panel: 'flex h-full w-screen max-w-none flex-col rounded-none', body: 'min-h-0 flex-1 overflow-y-scroll' } },
    },
  },
  defaults: { placement: 'top' },
}
