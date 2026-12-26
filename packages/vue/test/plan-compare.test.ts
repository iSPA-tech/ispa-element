import { nextTick } from 'vue'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { IPlanCompare, IspaElement } from '../src/index.ts'
import { expectContract } from './contract.ts'

const plans = [
  { id: 'free', name: 'Free', price: 0, period: '/month' },
  { id: 'pro', name: 'Pro', price: 29, period: '/month', highlight: true, seatPrice: 5, ctaLabel: 'Choose Pro', ctaHref: '/buy/pro' },
  { id: 'ent', name: 'Enterprise', price: null, priceLabel: 'Contact us' },
]
const features = [
  { id: 'projects', label: 'Projects', group: 'Basics' },
  { id: 'support', label: 'Support', group: 'Basics' },
  { id: 'sso', label: 'Single sign-on', group: 'Security' },
  { id: 'audit', label: 'Audit log', group: 'Security' },
]
const values = {
  projects: { free: '3', pro: '30', ent: 'Unlimited' },
  support: { free: true, pro: true, ent: true },
  sso: { free: false, pro: false, ent: true },
  audit: { ent: true },
}
const mountC = (props: Record<string, unknown> = {}) =>
  mount(IPlanCompare, { props: { plans, features, values, ...props }, global: { plugins: [IspaElement] } })
const rowLabels = (w: ReturnType<typeof mountC>) => w.findAll('tbody th[scope="row"]').map((th) => th.text())

describe('IPlanCompare', () => {
  it('renders th scope col for plans and row for features', () => {
    const w = mountC()
    expect(w.findAll('thead th[scope="col"]').map((th) => th.text())).toEqual(expect.arrayContaining([expect.stringContaining('Free'), expect.stringContaining('Pro'), expect.stringContaining('Enterprise')]))
    expect(rowLabels(w)).toEqual(['Projects', 'Support', 'Single sign-on', 'Audit log'])
  })

  it('boolean values have sr-only text, strings render as text', () => {
    const w = mountC()
    const support = w.findAll('tbody tr').find((tr) => tr.text().includes('Support'))!
    expect(support.findAll('.sr-only').map((s) => s.text())).toEqual(['Included', 'Included', 'Included'])
    const sso = w.findAll('tbody tr').find((tr) => tr.text().includes('Single sign-on'))!
    expect(sso.findAll('.sr-only').map((s) => s.text())).toEqual(['Not included', 'Not included', 'Included'])
    expect(w.text()).toContain('Unlimited')
  })

  it('differencesOnly hides rows where all plans match and shows the rest', async () => {
    const w = mountC({ differencesOnly: true })
    expect(rowLabels(w)).toEqual(['Projects', 'Single sign-on', 'Audit log'])
    await w.setProps({ differencesOnly: false })
    expect(rowLabels(w)).toHaveLength(4)
  })

  it('the switch emits update:differencesOnly and hides rows without a parent', async () => {
    const w = mountC()
    await w.get('input[type="checkbox"]').setValue(true)
    expect(w.emitted('update:differencesOnly')![0]).toEqual([true])
    expect(rowLabels(w)).toHaveLength(3)
  })

  it('group headers render as rowgroup and a group with no visible rows hides its header', async () => {
    const w = mountC()
    expect(w.findAll('th[scope="rowgroup"]').map((th) => th.text())).toEqual(['Basics', 'Security'])
    const flat = [
      { id: 'a', label: 'Same', group: 'Same group' },
      { id: 'b', label: 'Different', group: 'Other' },
    ]
    const v = { a: { free: true, pro: true, ent: true }, b: { free: true, pro: false, ent: false } }
    const hidden = mountC({ features: flat, values: v, differencesOnly: true })
    expect(hidden.findAll('th[scope="rowgroup"]').map((th) => th.text())).toEqual(['Other'])
  })

  it('the highlighted plan is marked with a badge', () => {
    const w = mountC()
    expect(w.findAll('[data-highlight="true"]').length).toBeGreaterThan(0)
    expect(w.text()).toContain('Recommended')
  })

  it('shows plan prices, a priceLabel when price is null and the call to action', () => {
    const w = mountC()
    expect(w.text()).toContain('$29')
    expect(w.text()).toContain('Contact us')
    expect(w.get('a[href="/buy/pro"]').text()).toBe('Choose Pro')
  })

  it('seats null hides the calculator; a number shows totals with seatPrice', async () => {
    expect(mountC().find('input[type="number"]').exists()).toBe(false)
    const w = mountC({ seats: 4 })
    expect((w.get('input[type="number"]').element as HTMLInputElement).value).toBe('4')
    const totals = w.findAll('[data-part="total"]').map((t) => t.text())
    expect(totals).toEqual(['$0', '$49', 'Contact us'])
    await w.get('input[type="number"]').setValue('10')
    expect(w.emitted('update:seats')!.at(-1)).toEqual([10])
    expect(w.findAll('[data-part="total"]')[1]!.text()).toBe('$79')
  })

  it('a seat count below 1 is raised to 1 and junk is ignored', async () => {
    const w = mountC({ seats: 4 })
    await w.get('input[type="number"]').setValue('0')
    expect(w.emitted('update:seats')!.at(-1)).toEqual([1])
    await w.get('input[type="number"]').setValue('')
    expect(w.html()).not.toContain('NaN')
  })

  it('formats with currency and locale', () => {
    const w = mountC({ seats: 1, currency: 'VND', locale: 'vi', plans: [{ id: 'free', name: 'Basic', price: 290000 }], features: [], values: {} })
    expect(w.text()).toContain('290.000')
  })

  it('the scroll region is focusable and labelled', () => {
    const region = mountC().get('[role="region"]')
    expect(region.attributes('tabindex')).toBe('0')
    expect(region.attributes('aria-label')).toBe('Compare plans')
    expect(region.classes()).toContain('overflow-x-auto')
  })

  it('survives empty input', () => {
    expect(mountC({ plans: [], features: [], values: {} }).html()).not.toContain('NaN')
  })

  it('matches its contract', () => {
    expectContract(IPlanCompare, 'plan-compare')
  })

  it('takes the values of a database: numeric text, number ids and number cells', () => {
    const w = mountC({
      plans: [{ id: 1, name: 'Pro', price: '29.00', seatPrice: '5.25' }, { id: 2, name: 'Max', price: 29.5 }, { id: 3, name: 'Ask', price: '', priceLabel: 'Contact us' }],
      features: [{ id: 7, label: 'Projects' }],
      values: { 7: { 1: 10, 2: 0 } },
      seats: 2,
    })
    expect(w.findAll('[data-part="price"]').map((p) => p.text())).toEqual(['$29', '$29.50', 'Contact us'])
    expect(w.findAll('[data-part="total"]').map((p) => p.text())).toEqual(['$39.50', '$29.50', 'Contact us'])
    expect(w.findAll('tbody td').map((td) => td.text())).toEqual(['10', '0', '—Not included'])
  })

  it('drops an address that would run code', () => {
    const w = mountC({ plans: [{ id: 'a', name: 'A', price: 1, ctaLabel: 'Buy', ctaHref: 'java\nscript:alert(1)' }] })
    expect(w.find('thead a').exists()).toBe(false)
  })

  it('says where a seat total comes from', async () => {
    const w = mountC({ seats: 5 })
    expect(w.findAll('[data-part="per-seat"]').map((p) => p.text())).toEqual(['+ $5 per seat'])
    expect(w.get('[data-part="for-seats"]').text()).toBe('for 5 seats')
    await w.get('input[type="number"]').setValue('1')
    expect(w.get('[data-part="for-seats"]').text()).toBe('for 1 seat')
    expect(mountC().find('[data-part="per-seat"]').exists()).toBe(false)
  })

  it('on a phone shows one plan, the highlighted one first, and a picker changes it', async () => {
    const w = mountC()
    await nextTick()
    const shown = () => w.findAll('thead th[scope="col"]').map((th) => !th.classes().includes('max-sm:hidden'))
    expect(shown()).toEqual([false, true, false])
    await w.get('[data-part="picker"] select').setValue('Enterprise')
    expect(shown()).toEqual([false, false, true])
  })

  it('fills only the button of the highlighted plan', () => {
    const w = mountC({ plans: plans.map((plan) => ({ ...plan, ctaLabel: 'Buy', ctaHref: '/buy' })) })
    expect(w.findAll('thead a').map((a) => a.classes().includes('bg-primary'))).toEqual([false, true, false])
  })
})
