import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { defineComponent } from 'vue'
import { IButton, ICheckboxGroup, IRadioButton, IRadioGroup } from '../src/index.ts'

// The looks that only the Vue component writes. The recipes are covered in packages/core/test/forced-colors.test.ts, and the browser check is
// packages/gate/src/forced-colors.spec.ts.
const view = (template: string) => mount(defineComponent({ components: { IButton, ICheckboxGroup, IRadioButton, IRadioGroup }, template }))

describe('forced colours', () => {
  it('draws the segments of radio buttons with a border and fills the chosen one', () => {
    const buttons = view('<IRadioGroup model-value="a" option-type="button" :options="[{ label: \'One\', value: \'a\' }, { label: \'Two\', value: \'b\' }]" />').findAll('label')
    expect(buttons.map((button) => button.classes().includes('forced-colors:border'))).toEqual([true, true])
    expect(buttons.map((button) => button.classes().includes('forced-colors:bg-[Highlight]'))).toEqual([true, false])
  })

  it('draws the edge of a checkbox chip', () => {
    const chip = view('<ICheckboxGroup look="chip" :model-value="[]" :options="[{ label: \'Chip\', value: \'c\' }]" />').get('[data-part="chip"]')
    expect(chip.classes()).toContain('forced-colors:border')
  })

  it('draws the edge of a button, the colour-named variants too, and leaves a link without one', () => {
    for (const variant of ['default', 'primary', 'solid-green', 'gray']) expect(view(`<IButton variant="${variant}">A</IButton>`).classes(), variant).toContain('forced-colors:border')
    const link = view('<IButton variant="link">A</IButton>').classes()
    expect(link).toContain('forced-colors:text-[LinkText]')
    expect(link).not.toContain('forced-colors:border')
  })
})
