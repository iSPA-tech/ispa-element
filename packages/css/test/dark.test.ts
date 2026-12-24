import type { Recipe } from '@ispa-tech/element-core'
import { expect, it } from 'vitest'
import { buildRecipeCss } from '../src/build-recipe.ts'

it('makes `dark:` follow the switch of the tokens, not the setting of the device', async () => {
  const recipe: Recipe = { block: 'ispa-x', root: 'text-red-700 dark:text-red-400', parts: {}, variants: {}, defaults: {} }
  const css = await buildRecipeCss(recipe)
  expect(css).not.toContain('prefers-color-scheme')
  expect(css).toMatch(/\.ispa-x:where\([^{]*\[data-theme=["']?dark["']?\]/)
}, 30_000)
