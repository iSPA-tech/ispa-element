import { switchRecipe } from '@ispa-tech/element-core'
import { expect, it } from 'vitest'
import { buildRecipeCss } from '../src/build-recipe.ts'

it('a switch with two texts shows the one of its state', async () => {
  // The build writes `:has( > x)` and joins the rules that share their styles into one list of selectors.
  const css = (await buildRecipeCss(switchRecipe)).replace(/\s+/g, ' ').replaceAll('( >', '(>')
  const hidden = [...css.matchAll(/([^{}]+)\{ display: none; \}/g)].flatMap((rule) => rule[1]!.split(/,(?![^(]*\))/).map((selector) => selector.trim()))
  const hides = (selector: string) => hidden.includes(selector)
  expect(hides('.ispa-switch__control:has(> :checked) ~ .ispa-switch__label .ispa-switch__text-off')).toBe(true)
  expect(hides('.ispa-switch__control:has(> input:not(:checked)) ~ .ispa-switch__label .ispa-switch__text-on')).toBe(true)
}, 30_000)
