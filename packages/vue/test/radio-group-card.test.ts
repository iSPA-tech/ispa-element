import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { ref } from 'vue'
import { IRadioGroup, IspaElement } from '../src/index.ts'

const wrappers: Array<{ unmount(): void }> = []
function mountWith(template: string, state: Record<string, unknown>) {
  const w = mount({ components: { IRadioGroup }, setup: () => state, template }, { attachTo: document.body, global: { plugins: [[IspaElement, {}]] } })
  wrappers.push(w)
  return w
}
const PLANS = [
  { label: 'Starter', value: 'starter', description: 'For one site', extra: '99.000đ' },
  { label: 'Pro', value: 'pro', description: 'For a team' },
  { label: 'Agency', value: 'agency', disabled: true },
]

afterEach(() => {
  for (const w of wrappers.splice(0)) w.unmount()
  document.body.innerHTML = ''
})

describe('IRadioGroup cards', () => {
  it('renders each option as a card label around a native radio, with description and extra', () => {
    const plan = ref('pro')
    const w = mountWith('<IRadioGroup v-model="plan" option-type="card" :options="plans" aria-label="Plan" />', { plan, plans: PLANS })
    const cards = w.findAll('label[data-part="card"]')
    expect(cards).toHaveLength(3)
    // The radio is inside the label, so a click anywhere on the card chooses it.
    expect(cards.every((card) => card.find('input[type="radio"]').exists())).toBe(true)
    expect(cards[0]!.get('[data-part="label"]').text()).toBe('Starter')
    expect(cards[0]!.get('[data-part="description"]').text()).toBe('For one site')
    expect(cards[0]!.get('[data-part="extra"]').text()).toBe('99.000đ')
    expect(cards[1]!.find('[data-part="extra"]').exists()).toBe(false)
    const radios = w.findAll<HTMLInputElement>('input')
    expect(radios.map((radio) => radio.element.checked)).toEqual([false, true, false])
    expect(radios[2]!.attributes('disabled')).toBeDefined()
    expect(new Set(radios.map((radio) => radio.attributes('name'))).size).toBe(1)
  })

  it('chooses on change and keeps the value type; arrow keys still move', async () => {
    const plan = ref<string | number>('starter')
    const w = mountWith('<IRadioGroup v-model="plan" option-type="card" :options="plans" />', { plan, plans: [{ label: 'One', value: 1 }, { label: 'Two', value: 2 }, { label: 'Three', value: 3 }] })
    const radios = w.findAll<HTMLInputElement>('input')
    await radios[1]!.setValue(true)
    expect(plan.value).toBe(2)
    radios[1]!.element.focus()
    await radios[1]!.trigger('keydown', { key: 'ArrowDown' })
    expect(plan.value).toBe(3)
  })

  it('lays cards out in one column, and in cols columns from 640px', () => {
    const w = mountWith('<IRadioGroup option-type="card" :cols="3" :options="plans" />', { plans: PLANS })
    const root = w.get('[role="radiogroup"]')
    expect(root.classes()).toContain('grid-cols-1')
    expect(root.classes().some((c) => c.startsWith('sm:[grid-template-columns'))).toBe(true)
    expect(root.attributes('style')).toContain('--cols: 3')
    const bad = mountWith('<IRadioGroup option-type="card" :cols="0" :options="plans" />', { plans: PLANS })
    expect(bad.get('[role="radiogroup"]').attributes('style')).toContain('--cols: 1')
  })

  it('plain options and button segments are unchanged', () => {
    const w = mountWith('<IRadioGroup :options="plans" />', { plans: PLANS })
    expect(w.find('[data-part="card"]').exists()).toBe(false)
    expect(w.get('[role="radiogroup"]').classes()).toContain('inline-flex')
  })
})
