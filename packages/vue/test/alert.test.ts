import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { ref } from 'vue'
import { IAlert, IspaElement } from '../src/index.ts'
import { expectContract } from './contract.ts'

const mountAlert = (props: Record<string, unknown> = {}, slots: Record<string, string> = { default: 'Saved.' }) =>
  mount(IAlert, { props, slots })

describe('IAlert', () => {
  it('type alias maps to variant', () => {
    // 0.x call sites: <i-alert type="danger" accent> and <i-alert type="success">.
    const danger = mountAlert({ type: 'danger', accent: true })
    expect(danger.classes()).toEqual(expect.arrayContaining(['bg-danger-soft', 'text-danger-ink', 'border-l-4', 'border-danger']))
    expect(mountAlert({ type: 'success' }).classes()).toEqual(expect.arrayContaining(['bg-success-soft', 'text-success-ink']))
    // The new prop gives the same result, and wins when both are given.
    expect(mountAlert({ variant: 'danger', accent: true }).attributes('class')).toBe(danger.attributes('class'))
    expect(mountAlert({ variant: 'info', type: 'danger' }).classes()).toContain('bg-info-soft')
  })

  it('renders each variant on its status tokens and an unknown one as default', () => {
    for (const v of ['info', 'success', 'warning', 'danger']) {
      expect(mountAlert({ variant: v }).classes()).toEqual(expect.arrayContaining([`bg-${v}-soft`, `text-${v}-ink`]))
    }
    const neutral = mountAlert().attributes('class')
    expect(neutral).toContain('bg-surface-sunken')
    expect(mountAlert({ variant: 'nope' }).attributes('class')).toBe(neutral)
    expect(mountAlert({ type: 'nope' }).attributes('class')).toBe(neutral)
    // No accent: no left border.
    expect(mountAlert({ variant: 'danger' }).classes()).not.toContain('border-l-4')
  })

  it('has no colours with `none`, and the icon of the default', () => {
    const own = mountAlert({ variant: 'none' })
    expect(own.classes().filter((name) => /^(?:bg|text|border)-/.test(name))).toEqual([])
    expect(own.find('path').attributes('d')).toBe(mountAlert().find('path').attributes('d'))
    expect(own.attributes('role')).toBe('status')
  })

  it('danger alert uses role alert', () => {
    expect(mountAlert({ variant: 'danger' }).attributes('role')).toBe('alert')
    expect(mountAlert({ variant: 'warning' }).attributes('role')).toBe('alert')
    expect(mountAlert({ type: 'danger' }).attributes('role')).toBe('alert')
    for (const v of ['default', 'info', 'success']) expect(mountAlert({ variant: v }).attributes('role')).toBe('status')
  })

  it('dismiss closes and emits close and update:modelValue', async () => {
    const w = mountAlert({ dismissible: true })
    const button = w.get('button')
    expect(button.attributes('type')).toBe('button')
    expect(button.attributes('aria-label')).toBe('Dismiss')
    await button.trigger('click')
    expect(w.emitted('update:modelValue')).toEqual([[false]])
    expect(w.emitted('close')).toHaveLength(1)
    expect(w.emitted('close')![0]![0]).toBeInstanceOf(Event)
    // No v-model bound: the alert still hides itself.
    expect(w.find('[role]').exists()).toBe(false)
  })

  it('dismiss alias shows the button, and there is none by default', () => {
    expect(mountAlert({ dismiss: true }).find('button').exists()).toBe(true)
    expect(mountAlert().find('button').exists()).toBe(false)
  })

  it('follows v-model in both directions', async () => {
    const hidden = mountAlert({ modelValue: false })
    expect(hidden.find('[role]').exists()).toBe(false)
    await hidden.setProps({ modelValue: true })
    expect(hidden.find('[role]').exists()).toBe(true)

    const open = ref(true)
    const w = mount({
      components: { IAlert },
      setup: () => ({ open }),
      template: '<IAlert v-model="open" dismissible>Saved.</IAlert>',
    })
    await w.get('button').trigger('click')
    expect(open.value).toBe(false)
    expect(w.find('[role]').exists()).toBe(false)
    open.value = true
    await w.vm.$nextTick()
    expect(w.find('[role]').exists()).toBe(true)
  })

  it('renders the title as text, the title slot, and the message', () => {
    const w = mountAlert({ title: '<b>Heads up</b>' }, { default: '<p>Body</p>' })
    expect(w.get('[data-part="title"]').text()).toBe('<b>Heads up</b>')
    expect(w.find('[data-part="title"] b').exists()).toBe(false)
    expect(w.get('[data-part="message"]').html()).toContain('<p>Body</p>')
    expect(w.get('[data-part="message"]').classes()).toContain('mt-2')

    const slotted = mountAlert({}, { default: 'Body', title: '<em>From slot</em>' })
    expect(slotted.get('[data-part="title"] em').text()).toBe('From slot')
    // No title: no heading and no gap above the message.
    const plain = mountAlert()
    expect(plain.find('[data-part="title"]').exists()).toBe(false)
    expect(plain.get('[data-part="message"]').classes()).not.toContain('mt-2')
  })

  it('shows a decorative icon for the variant', () => {
    const icon = mountAlert({ variant: 'success' }).get('svg')
    expect(icon.attributes('aria-hidden')).toBe('true')
    const paths = ['default', 'info', 'success', 'warning', 'danger'].map((v) => mountAlert({ variant: v }).get('svg path').attributes('d'))
    expect(new Set(paths).size).toBe(5)
  })

  it('takes the dismiss label from t', () => {
    const w = mount(IAlert, {
      props: { dismissible: true },
      global: { plugins: [[IspaElement, { t: (key: string, fallback: string) => (key === 'ispa.alert.dismiss' ? 'Đóng' : fallback) }]] },
    })
    expect(w.get('button').attributes('aria-label')).toBe('Đóng')
  })

  it('keeps the 0.x box: radius and caller classes', () => {
    const w = mount(IAlert, { props: { type: 'danger', accent: true }, attrs: { class: 'mx-auto' } })
    expect(w.classes()).toEqual(expect.arrayContaining(['i-alert', 'rounded-md', 'rounded-l-none', 'mx-auto']))
  })

  it('alert matches its contract', () => {
    expectContract(IAlert, 'alert')
  })

  it('keeps the old admin footprint: 40px for a message, 88px with a description, no outer margin', () => {
    // Message only: 1px border + 8px padding + 22px line + 8px + 1px = 40px.
    const plain = mountAlert()
    expect(plain.classes()).toEqual(expect.arrayContaining(['py-[9px]', 'px-[13px]']))
    expect(plain.classes()).not.toContain('mb-2')
    expect(plain.classes()).not.toContain('p-4')
    expect(plain.get('[data-part="message"]').classes()).toContain('leading-[22px]')
    // Title and message: 1px + 16px padding, 24px title, 8px gap, 22px line = 88px.
    const rich = mountAlert({ title: 'Heads up' })
    expect(rich.classes()).toEqual(expect.arrayContaining(['py-[17px]', 'px-[25px]']))
    expect(rich.get('[data-part="title"]').classes()).toEqual(expect.arrayContaining(['text-base', 'leading-6']))
    expect(rich.get('[data-part="message"]').classes()).toEqual(expect.arrayContaining(['mt-2', 'leading-[22px]']))
  })

  it('dismissing with the focus on the button does not drop the focus', async () => {
    document.body.innerHTML = '<main></main>'
    const w = mount(IAlert, { props: { dismissible: true }, attachTo: document.body.querySelector('main')!, global: { plugins: [IspaElement] } })
    const button = w.get('button').element as HTMLButtonElement
    button.focus()
    button.click()
    expect(document.activeElement).toBe(document.querySelector('main'))
    w.unmount()
  })
})

it('the title is a heading of the level that the page asks for', () => {
  const tag = (headingLevel?: number) => mount(IAlert, { props: { title: 'T', headingLevel } }).get('[data-part="title"]').element.tagName
  expect([tag(), tag(2), tag(9)]).toEqual(['H3', 'H2', 'H3'])
})
