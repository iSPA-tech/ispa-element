import type { Recipe } from './types.ts'

export const avatarRecipe: Recipe = {
  block: 'ispa-avatar',
  root: 'relative inline-flex shrink-0 items-center justify-center overflow-hidden bg-avatar align-middle text-ink-muted select-none after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:inset-ring after:inset-ring-ink/10',
  parts: {
    image: { base: 'size-full object-cover' },
    fallback: { base: 'flex items-center justify-center leading-none whitespace-nowrap' },
    icon: { base: 'size-[60%]' },
  },
  variants: {
    // `pixels` reads `--avatar-size` and `--avatar-font`, which the component sets from the number.
    size: { small: 'size-6 text-xs', default: 'size-8 text-sm', large: 'size-10 text-base', pixels: 'size-(--avatar-size) text-(length:--avatar-font)' },
    shape: { circle: 'rounded-full', square: 'rounded-lg' },
  },
  defaults: { size: 'default', shape: 'circle' },
}
