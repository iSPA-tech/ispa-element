import { drawerRecipe } from '@ispa-tech/element-core'
import { expect, it } from 'vitest'
import { buildRecipeCss } from '../src/build-recipe.ts'

it('a drawer header that holds the close button keeps its place at the end free', async () => {
  const css = (await buildRecipeCss(drawerRecipe)).replace(/\s+/g, ' ')
  expect(css).toContain('.ispa-drawer__header:has( > .ispa-drawer__close) { padding-inline-end: 64px; }')
}, 30_000)
