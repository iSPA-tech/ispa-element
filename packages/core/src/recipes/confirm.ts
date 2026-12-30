import { GLASS } from './panel.ts'
import type { Recipe } from './types.ts'

/** The block is the native dialog. The two buttons are those of the button. */
export const confirmRecipe: Recipe = {
  block: 'ispa-confirm',
  root: `m-auto w-104 max-w-[calc(100vw-32px)] rounded-xl border-0 bg-surface p-0 text-sm text-ink shadow-lg inset-ring inset-ring-border backdrop:bg-shade-strong open:animate-fade-in forced-colors:border forced-colors:border-[CanvasText] expressive:open:animate-pop-in expressive:open:[animation-duration:220ms] ${GLASS}`,
  parts: {
    body: { base: 'p-6' },
    message: { base: 'flex items-start gap-3' },
    icon: { base: 'mt-0.5 block size-5 shrink-0' },
    text: { base: 'min-w-0 flex-1 wrap-break-word' },
    title: { base: 'm-0 text-base font-semibold text-ink', reset: 'text' },
    content: { base: 'text-sm text-ink-muted' },
    'confirm-text': { base: 'mt-4' },
    label: { base: 'block text-sm text-ink' },
    expected: { base: 'font-semibold' },
    // The halo of the focus is an outline, as on the other fields: the compiled CSS cannot join two shadows of different rules.
    field: {
      base: 'mt-2 block w-full rounded-md border-0 bg-surface px-3 py-2 text-sm text-ink inset-ring inset-ring-border-strong hover:inset-ring-ink-faint/60 focus:inset-ring-focus focus:outline-3 focus:outline-offset-0 focus:outline-focus/20 forced-colors:border forced-colors:border-[CanvasText]',
      reset: 'input',
    },
    actions: { base: 'mt-6 flex flex-wrap justify-end gap-2' },
    // The button leaves its margin to the page, and a host theme may give every button one.
    answer: { base: 'm-0' },
  },
  variants: {
    // A question has the warning mark, red when the action destroys something.
    tone: {
      confirm: { parts: { icon: 'text-warning-mark' } },
      destroy: { parts: { icon: 'text-danger-mark' } },
      info: { parts: { icon: 'text-info-mark' } },
      success: { parts: { icon: 'text-success-mark' } },
    },
  },
  defaults: { tone: 'confirm' },
  flags: { titled: { parts: { content: 'mt-2' } } },
}
