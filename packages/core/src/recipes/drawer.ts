import type { Recipe } from './types.ts'

// Header padding 16px 24px with a bottom border, title 16px/600 line height 1.5, the close button before the title with 12px after it, body
// padding 24px, footer padding 8px 16px with a top border. The dark area is black at 45%, in both themes.
// `overflow-clip` and not `hidden`: opening moves the focus into the panel while that is still off the screen, and a hidden
// overflow is scrolled to it, which takes the slide away. The dark area fades by its colour, so the panel itself stays solid;
// it is a transition because an animation cannot override a background that an app makes `!important`.
export const drawerRecipe: Recipe = {
  block: 'ispa-drawer',
  root: 'fixed inset-0 m-0 size-full max-h-none max-w-none overflow-clip border-0 bg-black/45 p-0 text-ink transition-[background-color] duration-base ease-standard starting:open:bg-transparent',
  parts: {
    wrap: { base: 'flex size-full' },
    panel: { base: 'flex max-h-full max-w-full min-h-0 min-w-0 flex-col bg-surface text-sm leading-[1.5715] text-ink shadow-lg animate-drawer-in' },
    header: { base: 'flex shrink-0 items-center border-b border-border px-6 py-4' },
    close: {
      base: 'me-3 flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-sm text-ink-muted transition-colors duration-fast ease-standard hover:bg-surface-sunken hover:text-ink motion-reduce:transition-none',
      reset: 'button',
    },
    'close-icon': { base: 'size-4' },
    title: { base: 'm-0 min-w-0 flex-1 text-base leading-normal font-semibold wrap-break-word text-ink', reset: 'text' },
    extra: { base: 'ms-auto shrink-0' },
    body: { base: 'min-h-0 flex-1 overflow-auto p-6 wrap-break-word' },
    footer: { base: 'shrink-0 border-t border-border px-4 py-2' },
  },
  // The panel slides in from the edge it is on: the side's offset is given to the `drawer-in` keyframes.
  variants: {
    placement: {
      right: { parts: { panel: 'ml-auto h-full [--drawer-x:100%] [--drawer-y:0px]' } },
      left: { parts: { panel: 'mr-auto h-full [--drawer-x:-100%] [--drawer-y:0px]' } },
      top: { parts: { panel: 'mb-auto w-full [--drawer-x:0px] [--drawer-y:-100%]' } },
      bottom: { parts: { panel: 'mt-auto w-full [--drawer-x:0px] [--drawer-y:100%]' } },
    },
  },
  defaults: { placement: 'right' },
}
