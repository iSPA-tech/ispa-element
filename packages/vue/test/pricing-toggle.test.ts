import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { nextTick, ref } from 'vue'
import { IPricingToggle, IspaElement } from '../src/index.ts'
import { expectContract } from './contract.ts'

const PLANS = [
  { name: 'Basic', hint: 'One workspace', monthly: 199000, yearly: 166000, features: ['3 projects', '40 templates'] },
  { name: 'Pro', hint: 'Teams', monthly: 399000, yearly: 333000, features: ['Unlimited projects', 'Priority support'], recommended: true },
]

function mountToggle(props: Record<string, unknown> = {}) {
  const plan = ref(1)
  const cycle = ref('monthly')
  const w = mount(
    {
      components: { IPricingToggle },
      setup: () => ({ plan, cycle, plans: PLANS, props }),
      template: `<IPricingToggle v-model:plan="plan" v-model:cycle="cycle" :plans="plans" yearly-note="2 months free" v-bind="props">
        <template #action="{ plan: chosen, cycle: billing }"><button type="button" data-testid="start">Start with {{ chosen.name }} ({{ billing }})</button></template>
      </IPricingToggle>`,
    },
    { attachTo: document.body, global: { plugins: [[IspaElement, { locale: () => 'vi-VN', icons: { check: 'M0 0' } }]] } },
  )
  const prices = () => w.findAll('[data-part="final-text"]').map((el) => el.text().replace(/ /g, ' '))
  return { w, plan, cycle, prices }
}

afterEach(() => {
  document.body.innerHTML = ''
})

describe('IPricingToggle', () => {
  it('pricing-toggle matches its contract', () => {
    expectContract(IPricingToggle, 'pricing-toggle')
  })

  it('renders every plan with its monthly price and marks the chosen one', () => {
    const { w, prices } = mountToggle()
    expect(prices()).toEqual(['199.000 ₫', '399.000 ₫'])
    const radios = w.findAll<HTMLInputElement>('input[type="radio"]')
    expect(radios.map((r) => r.element.checked)).toEqual([false, true])
    expect(new Set(radios.map((r) => r.attributes('name'))).size).toBe(1)
    expect(w.find('[data-part="plan"]:nth-of-type(2)').text()).toContain('Recommended')
    expect(w.find('[data-part="note"]').text()).toBe('2 months free')
    // The yearly line is in the markup but not shown while paying monthly.
    expect(w.findAll('[data-part="per-year"]').every((el) => (el.element as HTMLElement).style.display === 'none')).toBe(true)
  })

  it('switches the billing cycle: prices, the yearly line and the events follow', async () => {
    const { w, cycle, prices } = mountToggle()
    await w.findAll('[role="radio"]')[1]!.trigger('click')
    expect(cycle.value).toBe('yearly')
    expect(prices()).toEqual(['166.000 ₫', '333.000 ₫'])
    const perYear = w.findAll<HTMLElement>('[data-part="per-year"]')
    expect(perYear[1]!.element.style.display).toBe('')
    expect(perYear[1]!.text().replace(/ /g, ' ')).toBe('3.996.000 ₫ per year')
    const toggle = w.findComponent(IPricingToggle)
    expect(toggle.emitted('update:cycle')).toEqual([['yearly']])
    expect(toggle.emitted('change')).toEqual([[{ plan: 1, cycle: 'yearly' }]])
    expect(w.get('[data-testid="start"]').text()).toBe('Start with Pro (yearly)')
  })

  it('chooses a plan: the feature list changes and enters only after a change', async () => {
    const { w, plan } = mountToggle()
    const lists = () => w.findAll<HTMLElement>('[data-part="features"] ul')
    expect(lists().map((ul) => ul.element.style.display)).toEqual(['none', ''])
    // Nothing enters on first render.
    expect(lists()[1]!.attributes('data-moved')).toBeUndefined()

    await w.findAll('input[type="radio"]')[0]!.setValue(true)
    expect(plan.value).toBe(0)
    expect(lists().map((ul) => ul.element.style.display)).toEqual(['', 'none'])
    expect(lists()[0]!.attributes('data-moved')).toBe('')
    expect(lists()[0]!.text()).toContain('40 templates')
    expect(w.findComponent(IPricingToggle).emitted('change')).toEqual([[{ plan: 0, cycle: 'monthly' }]])
    expect(w.get('[data-testid="start"]').text()).toBe('Start with Basic (monthly)')
  })

  it('places the highlight on the chosen plan', async () => {
    const { w, plan } = mountToggle()
    const highlight = w.get<HTMLElement>('[data-part="highlight"]')
    expect(highlight.element.hidden).toBe(false)
    expect(highlight.element.style.getPropertyValue('--h')).toBe('0px')
    plan.value = 0
    await nextTick()
    expect(highlight.element.style.getPropertyValue('--y')).toBe('0px')
    // The height is not animated: the highlight moves and resizes with translate and scale, and rests at scale 1.
    expect(highlight.element.style.getPropertyValue('--sy')).toBe('1')
    expect(highlight.classes()).toEqual(expect.arrayContaining(['origin-top', 'scale-y-(--sy)', 'data-ready:transition-[translate,scale]']))
  })

  it('wiggles the note when yearly billing is chosen, and takes a form name', async () => {
    const { w } = mountToggle({ name: 'plan' })
    expect(w.find('input[type="radio"]').attributes('name')).toBe('plan')
    const note = w.get('[data-part="note"]')
    expect(note.classes()).not.toContain('animate-wiggle')
    await w.findAll('[role="radio"]')[1]!.trigger('click')
    await new Promise((resolve) => requestAnimationFrame(() => resolve(null)))
    await nextTick()
    expect(note.classes()).toContain('animate-wiggle')
    await note.trigger('animationend')
    expect(note.classes()).not.toContain('animate-wiggle')
  })

  it('keeps the choice itself without v-model, and still follows the props', async () => {
    const w = mount(IPricingToggle, {
      props: { plans: PLANS },
      slots: { action: '<template #action="{ plan, cycle }"><i id="act">{{ plan.name }} {{ cycle }}</i></template>' },
      global: { plugins: [[IspaElement, { locale: () => 'vi-VN', icons: { check: 'M0 0' } }]] },
    })
    const lists = () => w.findAll<HTMLElement>('[data-part="features"] ul').map((ul) => ul.element.style.display !== 'none')
    await w.findAll('input[type="radio"]')[1]!.trigger('change')
    expect(w.emitted('update:plan')).toEqual([[1]])
    expect(lists()).toEqual([false, true])
    await w.findAll('[role="radio"]')[1]!.trigger('click')
    expect(w.emitted('change')).toEqual([[{ plan: 1, cycle: 'monthly' }], [{ plan: 1, cycle: 'yearly' }]])
    expect(w.get('#act').text()).toBe('Pro yearly')
    expect(w.findAll('[data-part="final-text"]').map((el) => el.text().replace(/\s/g, ' '))).toEqual(['166.000 ₫', '333.000 ₫'])
    await w.setProps({ plan: 1, cycle: 'yearly' })
    await w.setProps({ plan: 0 })
    expect(lists()).toEqual([true, false])
  })

  it('shows the cents of a price that has them, and none for a whole price', () => {
    const w = mount(IPricingToggle, {
      props: { currency: 'USD', cycle: 'yearly', plans: [{ name: 'A', monthly: 9.99, yearly: 8.33 }, { name: 'B', monthly: 15, yearly: 12 }] },
      global: { plugins: [[IspaElement, { locale: () => 'en-US', icons: { check: 'M0 0' } }]] },
    })
    expect(w.findAll('[data-part="final-text"]').map((el) => el.text())).toEqual(['$8.33', '$12'])
    expect(w.findAll('[data-part="per-year"]').map((el) => el.text())).toEqual(['$99.96 per year', '$144 per year'])
  })
})
