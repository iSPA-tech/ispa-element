import { buttonRecipe, recipeClasses } from '@ispa-tech/element-core'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { createCommentVNode, createTextVNode, defineComponent, h } from 'vue'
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

  it('have the same utilities for a circle with an icon alone, but for the padding that it takes away', () => {
    const icon = () => h('svg')
    const circle = (props: Record<string, unknown>, slots: Record<string, () => unknown> = { icon }) => mount(IButton, { props: { shape: 'circle', ...props }, slots }).get('button').classes().sort()
    for (const size of Object.keys(buttonRecipe.variants.size!)) {
      const expected = recipe({ size, round: true, 'icon-only': true }).filter((name) => name !== 'rounded-md' && !/^px-[^0]/.test(name))
      expect(circle({ size }), size).toEqual(expected)
      expect(circle({ size, loading: true }), size).toContain('aspect-square')
    }
    expect(circle({}, { icon, default: () => [createCommentVNode('v-if'), createTextVNode(' ')] })).toContain('aspect-square')
    for (const slot of ['left', 'default', 'right']) expect(circle({}, { icon, [slot]: () => 'Settings' }), slot).not.toContain('aspect-square')
    expect(circle({ block: true })).not.toContain('aspect-square')
    expect(circle({ shape: 'default' })).not.toContain('aspect-square')
  })

  it('goes back to a pill when a label appears', async () => {
    const button = mount(defineComponent({ props: { label: String }, setup: (props) => () => h(IButton, { shape: 'circle' }, { icon: () => h('svg'), default: () => props.label }) }))
    expect(button.classes()).toContain('aspect-square')
    await button.setProps({ label: 'Settings' })
    expect(button.classes()).not.toContain('aspect-square')
    expect(button.classes()).toContain('px-3')
  })

  it('have the same utilities for a destructive action', () => {
    for (const look of ['default', 'primary', 'dashed', 'ghost', 'text', 'link'])
      expect(recipe({ look: `${look}-danger` }), look).toEqual(drawn({ variant: look, danger: true }))
  })
})
