import type { Recipe } from './types.ts'

export const avatarGroupRecipe: Recipe = {
  block: 'ispa-avatar-group',
  // The letters are a little smaller than in an avatar alone, so the next avatar does not cover the second one.
  root: 'inline-flex items-center *:ring-2 *:ring-surface **:data-[part=fallback]:text-[0.85em]',
  parts: {},
  variants: {
    // How far the avatars overlap. `small` and a number of pixels have less room beside the letters.
    size: { small: '-space-x-0.5', default: '-space-x-1', large: '-space-x-1', pixels: '-space-x-[0.17em]' },
  },
  defaults: { size: 'default' },
}
