import type { Recipe } from './types.ts'

export const qrCodeRecipe: Recipe = {
  block: 'ispa-qr-code',
  root: 'inline-flex flex-col items-start gap-2',
  parts: {
    frame: { base: 'relative shrink-0' },
    code: { base: 'block size-full rounded-lg bg-white inset-ring inset-ring-border' },
    icon: { base: 'absolute top-1/2 left-1/2 block size-1/5 -translate-1/2 rounded-md bg-white object-contain p-[1.5%]' },
    error: { base: 'grid size-full place-items-center rounded-lg border border-border-strong p-3 text-center text-sm text-ink-muted' },
    download: {
      base: '-ms-2 inline-flex min-h-8 items-center rounded-md px-2 text-sm font-medium text-primary-ink underline underline-offset-2 hover:text-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus',
      reset: 'button',
    },
  },
  variants: {
    color: {
      ink: { parts: { code: 'text-base-900' } },
      primary: { parts: { code: 'text-brand-700' } },
    },
  },
  defaults: { color: 'ink' },
}
