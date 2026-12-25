import { formItemRecipe, recipeClasses, selectRecipe, tabsRecipe } from '@ispa-tech/element-core'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { h } from 'vue'
import IFormItem from '../src/components/i-form-item.vue'
import IInput from '../src/components/i-input.vue'
import ISelect from '../src/components/i-select.vue'
import ITabPanel from '../src/components/i-tab-panel.vue'
import ITabs from '../src/components/i-tabs.vue'

// These three keep a class list of their own, because their markup depends on more than the recipe knows. The recipe draws the same thing on
// the other platforms, so what both have in common is compared here.
const missing = (from: string, drawn: string[], except: string[] = []) => from.split(' ').filter((name) => name && !drawn.includes(name) && !except.includes(name))

describe('recipes beside a Vue component with its own classes', () => {
  it('tabs', () => {
    for (const [type, size] of [['line', 'xs'], ['line', 'base'], ['line', 'lg'], ['card', 'base']] as const) {
      const w = mount(ITabs, { props: { type, size }, slots: { default: () => [h(ITabPanel, { key: 'a', tab: 'A' }, () => 'a')] } })
      const { parts } = recipeClasses(tabsRecipe, { type, size: type === 'card' ? false : size })
      expect(missing(parts.tab!, w.get('[role="tab"]').classes()), `${type} ${size}`).toEqual([])
      expect(missing(parts.list!, w.get('[role="tablist"]').classes()), type).toEqual([])
    }
  })

  it('form item', () => {
    const w = mount(IFormItem, { props: { label: 'Name', required: true, help: 'Too short', extra: 'As in the passport', validateStatus: 'error' }, slots: { default: () => h(IInput) }, global: { provide: {} } })
    const { parts } = recipeClasses(formItemRecipe, { layout: false, tone: 'error' })
    const at = (part: string) => w.get(`[data-part="${part}"]`).classes()
    expect(missing(parts.required!, at('required'))).toEqual([])
    expect(missing(parts.help!, at('help'))).toEqual([])
    expect(missing(parts.extra!, at('extra'))).toEqual([])
    expect(missing(parts.control!, at('control-input'))).toEqual([])
  })

  it('select', () => {
    for (const size of ['xs', 'sm', 'base', 'md', 'lg']) {
      const w = mount(ISelect, { props: { size, options: [{ value: 1, label: 'One' }] } })
      const { parts } = recipeClasses(selectRecipe, { size })
      // Vue sets the cursor by its state.
      expect(missing(parts.field!, w.get('[data-part="selector"]').classes(), ['relative']), size).toEqual([])
      w.unmount()
    }
  })
})
