import { GLASS } from './panel.ts'
import type { Recipe } from './types.ts'

/** The block is the host: bottom right from 640px, the full width along the bottom on a phone. Only the messages take the pointer. */
export const toastRecipe: Recipe = {
  block: 'ispa-toast',
  root: 'pointer-events-none fixed inset-x-0 top-auto bottom-(--ispa-action-bar-offset,0px) z-(--z-toast) m-0 h-auto w-auto border-0 bg-transparent overflow-visible p-4 text-sm sm:left-auto sm:w-104 sm:max-w-full',
  parts: {
    'sr-only': { base: 'sr-only' },
    list: { base: 'flex flex-col gap-2' },
    // `--dx` is the way a finger has pushed the message.
    item: {
      base: `pointer-events-auto flex translate-x-(--dx) touch-pan-y animate-slide-in items-start gap-3 rounded-lg bg-surface p-3 text-sm text-ink shadow-lg inset-ring inset-ring-border expressive:[animation-duration:280ms] ${GLASS}`,
    },
    icon: { base: 'block size-5 shrink-0' },
    // An endless spin never settles under the clamp for less motion, so the ring stands still there.
    ring: { base: 'm-0.5 block size-4 shrink-0 animate-spin rounded-full border-2 border-solid border-current border-r-transparent text-ink-muted motion-reduce:animate-none' },
    content: { base: 'min-w-0 flex-1 wrap-break-word' },
    count: { base: 'shrink-0 text-ink-muted tabular-nums' },
    action: {
      base: '-my-1 inline-flex max-w-1/2 shrink-0 cursor-pointer rounded-md px-2 py-1 text-left text-sm font-medium text-primary-ink hover:bg-surface-hover',
      reset: 'button',
    },
    // The close button of the drawer (32px, larger under a finger), in the row.
    dismiss: {
      base:
        'relative -my-1.5 -me-1.5 flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-ink-muted transition-colors duration-fast ease-standard hover:bg-surface-hover hover:text-ink motion-reduce:transition-none ' +
        'pointer-coarse:after:absolute pointer-coarse:after:-inset-1.5',
      reset: 'button',
    },
    'dismiss-icon': { base: 'block size-4' },
  },
  variants: {
    tone: {
      info: { parts: { icon: 'text-info-mark' } },
      success: { parts: { icon: 'text-success-mark' } },
      warning: { parts: { icon: 'text-warning-mark' } },
      danger: { parts: { icon: 'text-danger-mark' } },
      loading: {},
    },
  },
  defaults: { tone: 'info' },
  // An animation and not a transition: the entry animation holds the opacity at 1, so there is no value to go on from.
  flags: { leaving: { parts: { item: 'pointer-events-none animate-fade-in [animation-direction:reverse] [animation-duration:var(--transition-duration-fast)]' } } },
}
