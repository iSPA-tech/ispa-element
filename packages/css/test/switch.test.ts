import { switchRecipe } from '@ispa-tech/element-core'
import { expect, it } from 'vitest'
import { buildRecipeCss } from '../src/build-recipe.ts'

it('a switch with two texts shows the one of its state', async () => {
  const css = (await buildRecipeCss(switchRecipe)).replace(/\s+/g, ' ')
  const hides = (selector: string) => css.includes(`${selector} { display: none`)
  expect(hides('.ispa-switch__control:has(> :checked) ~ .ispa-switch__label .ispa-switch__text-off')).toBe(true)
  expect(hides('.ispa-switch__control:has(> input:not(:checked)) ~ .ispa-switch__label .ispa-switch__text-on')).toBe(true)
}, 30_000)
