import { describe, expect, it } from 'vitest'
import { badgeRecipe, recipeClasses, recipeValue } from '../src/index.ts'

describe('recipeClasses', () => {
  it('falls back to the default of each variant for an unknown value', () => {
    const plain = recipeClasses(badgeRecipe, { variant: 'default', size: 'md' }).root
    expect(recipeClasses(badgeRecipe, { variant: 'nope', size: 'xl' }).root).toBe(plain)
    expect(recipeClasses(badgeRecipe, { variant: 'constructor', size: null }).root).toBe(plain)
    expect(recipeClasses(badgeRecipe).root).toBe(plain)
    expect(recipeValue(badgeRecipe, 'variant', 'toString')).toBe('default')
  })

  it('adds the utilities of the variant and of the flags that are on', () => {
    const { root } = recipeClasses(badgeRecipe, { variant: 'primary', dismissible: true, dot: false })
    expect(root.split(' ')).toEqual(expect.arrayContaining(['bg-primary-soft', 'px-3', 'pr-1']))
    expect(root.split(' ')).not.toContain('pl-2')
    expect(recipeClasses(badgeRecipe, { size: 'lg', 'dot-lg': true }).parts.dot).toBe('-ml-0.5 mr-1.5 size-2.5')
  })
})
