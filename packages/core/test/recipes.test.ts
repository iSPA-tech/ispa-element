import { describe, expect, it } from 'vitest'
import { badgeRecipe, bemClasses, recipeClasses, recipeValue, timelineItemRecipe } from '../src/index.ts'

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

describe('timelineItemRecipe', () => {
  const dot = (picked: Record<string, string | boolean>) => recipeClasses(timelineItemRecipe, picked).parts.dot!.split(' ')

  it('puts the colour on the dot, and blue for an unknown name', () => {
    expect(dot({ color: 'green' })).toContain('bg-green-500')
    expect(dot({ color: 'nope' })).toContain('bg-blue-500')
    expect(recipeClasses(timelineItemRecipe, { color: 'green' }).root).not.toContain('bg-')
  })

  it('has no colour with `false`, and the progress colours only with the flag', () => {
    expect(dot({ color: false }).filter((c) => c.includes('bg-'))).toEqual([])
    expect(dot({ color: false, progress: true })).toEqual(expect.arrayContaining(['bg-base-300', '[[data-state=lit]>&]:bg-primary-mark']))
    expect(dot({ color: 'blue' }).join(' ')).not.toContain('data-state')
  })

  it('writes the nested class the way Tailwind reads it', () => {
    for (const { parent, apply, utility } of timelineItemRecipe.nested!) expect(utility).toBe(`[${parent}>&]:${apply}`)
  })
})

describe('bemClasses', () => {
  it('names the block, its modifiers and only the parts a modifier changes', () => {
    const { root, parts } = bemClasses(badgeRecipe, { variant: 'danger', size: 'nope', dot: true })
    expect(root).toBe('ispa-badge ispa-badge--danger ispa-badge--md ispa-badge--dot')
    expect(parts.dot).toBe('ispa-badge__dot ispa-badge__dot--dot')
    expect(parts.remove).toBe('ispa-badge__remove')
  })

  it('leaves a variant out that is switched off', () => {
    expect(bemClasses(timelineItemRecipe, { color: false, progress: true }).root).toBe('ispa-timeline-item ispa-timeline-item--progress')
  })
})
