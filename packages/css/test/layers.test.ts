import { buttonRecipe, skeletonRecipe, tableRecipe, themeSwitchRecipe } from '@ispa-tech/element-core'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'
import { buildRecipeCss } from '../src/build-recipe.ts'

describe('the compiled file inside the CSS of an app', { timeout: 60_000 }, () => {
  it.each([buttonRecipe, skeletonRecipe, tableRecipe, themeSwitchRecipe])('has no layer that Tailwind 3 takes for its own directive ($block)', async (recipe) => {
    const layers: string[] = []
    postcss.parse(await buildRecipeCss(recipe)).walkAtRules('layer', (rule) => void layers.push(rule.params))
    expect(layers.filter((name) => ['base', 'components', 'utilities'].includes(name))).toEqual([])
  })

  it('stops the shine of a skeleton for reduced motion after every rule that draws it', async () => {
    const images: string[] = []
    postcss.parse(await buildRecipeCss(skeletonRecipe)).walkDecls('background-image', (decl) => {
      if ((decl.parent as postcss.Rule).selector.includes('__avatar')) images.push(decl.value)
    })
    expect(images.length).toBeGreaterThan(1)
    expect(images.at(-1)).toBe('none')
  })
})
