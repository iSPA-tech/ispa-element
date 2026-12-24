import { buttonRecipe, recipeClasses } from '@ispa-tech/element-core'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import IButton from '../src/components/i-button.vue'

// The compiled CSS of a button comes from the recipe, and the Vue button builds its own list from the same tables.
const drawn = (props: Record<string, unknown>) => mount(IButton, { props, slots: { default: 'Save' } }).get('button').classes().sort()
// The recipe says two defaults of Tailwind aloud, because a class of the compiled CSS has to hold a whole shadow and a whole transition.
const SPOKEN = ['shadow-none', 'duration-150']
const recipe = (picked: Record<string, string | boolean>) => [...new Set(recipeClasses(buttonRecipe, picked).root.split(' '))].filter((name) => !SPOKEN.includes(name)).sort()

describe('the button recipe and the Vue button', () => {
  it('have the same utilities for every look and size', () => {
    for (const look of ['default', 'primary', 'ghost', 'success', 'warning', 'danger', 'info', 'link', 'text', 'dashed'])
      for (const size of Object.keys(buttonRecipe.variants.size!)) expect(recipe({ look, size }), `${look} ${size}`).toEqual(drawn({ variant: look, size }))
  })

  it('have the same utilities for a destructive action', () => {
    for (const look of ['default', 'primary', 'dashed', 'ghost', 'text', 'link'])
      expect(recipe({ look: `${look}-danger` }), look).toEqual(drawn({ variant: look, danger: true }))
  })
})
