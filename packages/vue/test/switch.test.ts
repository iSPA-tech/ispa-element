import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'
import { ISwitch } from '../src/index.ts'
import { expectContract } from './contract.ts'

const mountSwitch = (props: Record<string, unknown> = {}, attrs: Record<string, unknown> = {}) =>
  mount(ISwitch, { props: { modelValue: false, ...props }, attrs })
const control = (w: ReturnType<typeof mountSwitch>) => w.get('button[role="switch"]')

describe('ISwitch', () => {
  it('normalises an unknown value to valueOff', () => {
    const w = mountSwitch({ modelValue: 'x' })
    expect(w.emitted('update:modelValue')).toEqual([[false]])
    // The default null is unknown too: pages rely on getting a clean "off".
    expect(mount(ISwitch).emitted('update:modelValue')).toEqual([[false]])
    expect(mountSwitch({ modelValue: null, valueOn: 'yes', valueOff: 'no' }).emitted('update:modelValue')).toEqual([['no']])
    // A known value is left alone.
    expect(mountSwitch({ modelValue: true }).emitted('update:modelValue')).toBeUndefined()
    expect(mountSwitch({ modelValue: false }).emitted('update:modelValue')).toBeUndefined()
  })

  it('custom values round-trip', async () => {
    const value = ref<number>(0)
    const w = mount({
      components: { ISwitch },
      setup: () => ({ value }),
      template: '<ISwitch v-model="value" :value-on="1" :value-off="0" />',
    })
    const button = w.get('button')
    expect(button.attributes('aria-checked')).toBe('false')
    await button.trigger('click')
    expect(value.value).toBe(1)
    expect(button.attributes('aria-checked')).toBe('true')
    await button.trigger('click')
    expect(value.value).toBe(0)
    expect(button.attributes('aria-checked')).toBe('false')
  })

  it('space toggles', async () => {
    // A native button of type "button": the browser turns Space and Enter into a click (proved with real keys
    // in the gate). The component adds no key handler of its own, which would toggle twice.
    const w = mountSwitch()
    const button = control(w)
    expect(button.element.tagName).toBe('BUTTON')
    expect(button.attributes('type')).toBe('button')
    await button.trigger('keydown', { key: ' ' })
    await button.trigger('keyup', { key: ' ' })
    expect(w.emitted('update:modelValue')).toBeUndefined()
    await button.trigger('click')
    expect(w.emitted('update:modelValue')).toEqual([[true]])
  })

  it('disabled ignores input', async () => {
    const w = mountSwitch({ disabled: true })
    const button = control(w)
    expect(button.attributes('disabled')).toBeDefined()
    await button.trigger('click')
    expect(w.emitted('update:modelValue')).toBeUndefined()
    expect(w.emitted('change')).toBeUndefined()
    // The state text does not toggle a disabled switch either.
    const labelled = mountSwitch({ disabled: true, textOn: 'On' })
    await labelled.get('label').trigger('click')
    expect(labelled.emitted('update:modelValue')).toBeUndefined()
  })

  it('loading keeps the focus, tells it is busy, and gives the page no click', async () => {
    const outer = vi.fn()
    const w = mount({ components: { ISwitch }, props: ['loading'], setup: () => ({ outer }), template: '<div @click="outer"><ISwitch :model-value="false" text-on="On" :loading="loading" /></div>' }, { attachTo: document.body, props: { loading: false } })
    const button = w.get('button')
    button.element.focus()
    await w.setProps({ loading: true })
    expect(document.activeElement).toBe(button.element)
    expect(button.attributes()).toMatchObject({ 'aria-busy': 'true', 'aria-disabled': 'true' })
    // The label presses the button too.
    button.element.click()
    w.get('label').element.click()
    expect(w.getComponent(ISwitch).emitted('update:modelValue')).toBeUndefined()
    // The click of the label itself is one of the page.
    expect(outer).toHaveBeenCalledOnce()
    await w.setProps({ loading: false })
    expect(button.attributes('aria-disabled')).toBeUndefined()
    // Disabled stays disabled, also while it is loading.
    expect(control(mountSwitch({ disabled: true, loading: true })).attributes('disabled')).toBeDefined()
    w.unmount()
  })

  it('aria-checked follows value', async () => {
    const w = mountSwitch({ modelValue: true })
    expect(control(w).attributes('aria-checked')).toBe('true')
    expect(control(w).attributes('aria-pressed')).toBeUndefined()
    await w.setProps({ modelValue: false })
    expect(control(w).attributes('aria-checked')).toBe('false')
    // The knob is on the far side only when on.
    expect(w.get('[data-part="knob"]').classes()).not.toContain('translate-x-5')
    await w.setProps({ modelValue: true })
    expect(w.get('[data-part="knob"]').classes()).toContain('translate-x-5')
  })

  it('textOn/textOff render', async () => {
    const w = mountSwitch({ textOn: 'Turned on', textOff: 'Turned off' })
    expect(w.get('label').text()).toBe('Turned off')
    await w.setProps({ modelValue: true })
    expect(w.get('label').text()).toBe('Turned on')
    // 0.x: with only textOn, it shows in both states.
    const single = mountSwitch({ textOn: 'Repeat' })
    expect(single.get('label').text()).toBe('Repeat')
    await single.setProps({ modelValue: true })
    expect(single.get('label').text()).toBe('Repeat')
    expect(mountSwitch().find('label').exists()).toBe(false)
  })

  it('change emits event then value', async () => {
    const onChange = vi.fn()
    const w = mountSwitch({}, { onChange })
    await control(w).trigger('click')
    expect(onChange).toHaveBeenCalledOnce()
    const [event, value] = onChange.mock.calls[0]!
    expect(event).toBeInstanceOf(Event)
    expect(value).toBe(true)
    // update:modelValue first, then change (0.x order).
    expect(Object.keys(w.emitted()).filter((name) => name !== 'click')).toEqual(['update:modelValue', 'change', 'toggle'])
    expect(w.emitted('change')![0]![1]).toBe(true)
  })

  it('toggle fires only for a person, with the value first', async () => {
    const onToggle = vi.fn()
    // 1 is neither true nor false: the mount normalises it, which must not look like a toggle.
    const w = mountSwitch({ modelValue: 1 }, { onToggle })
    expect(w.emitted('update:modelValue')).toEqual([[false]])
    expect(onToggle).not.toHaveBeenCalled()
    await control(w).trigger('click')
    expect(onToggle).toHaveBeenCalledOnce()
    expect(onToggle.mock.calls[0]![0]).toBe(true)
    expect(onToggle.mock.calls[0]![1]).toBeInstanceOf(Event)
  })

  it('names the switch by its title and state text, and describes it with desc', () => {
    const w = mountSwitch({ title: 'Automatic password', desc: 'We create one and email it.', textOn: 'On', textOff: 'Off' })
    const button = control(w)
    const ids = button.attributes('aria-labelledby')!.split(' ')
    expect(ids).toHaveLength(2)
    expect(ids.map((id) => w.get(`[id="${id}"]`).text())).toEqual(['Automatic password', 'Off'])
    expect(w.get(`[id="${button.attributes('aria-describedby')}"]`).text()).toBe('We create one and email it.')
    // The state text is a real label for the button: a click on it toggles the switch natively.
    expect(w.get('label').attributes('for')).toBe(button.attributes('id'))
    // With a title the row is full width; alone the switch is inline.
    expect(w.classes()).toContain('flex')
    expect(mountSwitch().classes()).toContain('inline-flex')
    expect(control(mountSwitch()).attributes('aria-labelledby')).toBeUndefined()
  })

  it('sends aria attributes to the button and everything else to the root', () => {
    const w = mountSwitch({}, { 'aria-label': 'Repeat every week', class: 'mt-2', 'data-testid': 'repeat' })
    expect(control(w).attributes('aria-label')).toBe('Repeat every week')
    expect(w.attributes('aria-label')).toBeUndefined()
    expect(w.classes()).toContain('mt-2')
    expect(w.attributes('data-testid')).toBe('repeat')
  })

  it('maps tones to tokens and falls back for an unknown tone', async () => {
    const track = (w: ReturnType<typeof mountSwitch>) => w.get('[data-part="track"]').classes()
    expect(track(mountSwitch({ modelValue: true }))).toContain('bg-success')
    expect(track(mountSwitch())).toContain('bg-border-strong')
    expect(track(mountSwitch({ colorOff: 'secondary' }))).toContain('bg-ink-faint')
    for (const tone of ['primary', 'danger', 'warning', 'info']) {
      expect(track(mountSwitch({ modelValue: true, colorOn: tone }))).toContain(tone === 'primary' ? 'bg-primary-mark' : `bg-${tone}`)
    }
    expect(track(mountSwitch({ modelValue: true, colorOn: 'violet' }))).toContain('bg-success')
    expect(track(mountSwitch({ colorOff: 'pink' }))).toContain('bg-border-strong')
  })

  it('moves the knob with the spring curve and stays still under reduced motion', () => {
    const knob = mountSwitch().get('[data-part="knob"]').classes()
    expect(knob).toEqual(
      expect.arrayContaining(['transition-[translate]', 'duration-base', 'ease-spring', 'motion-reduce:transition-none']),
    )
  })

  it('sizes the control: small 40x20, default 44x24, big 48x28', () => {
    expect(control(mountSwitch({ size: 'small' })).classes()).toEqual(expect.arrayContaining(['h-5', 'w-10']))
    expect(control(mountSwitch()).classes()).toEqual(expect.arrayContaining(['h-6', 'w-11']))
    expect(control(mountSwitch({ size: 'big' })).classes()).toEqual(expect.arrayContaining(['h-7', 'w-12']))
    expect(control(mountSwitch({ size: 'huge' })).classes()).toEqual(expect.arrayContaining(['h-6', 'w-11']))
  })

  it('shows a decorative icon on the knob with showIcon, and a font icon for the deprecated props', () => {
    expect(mountSwitch().find('[data-part="icon"]').exists()).toBe(false)
    const w = mountSwitch({ showIcon: true })
    const icons = w.findAll('[data-part="icon"]')
    expect(icons).toHaveLength(2)
    expect(icons.every((i) => i.attributes('aria-hidden') === 'true')).toBe(true)
    // Off: the cross shows, the check is transparent.
    expect(icons.map((i) => i.classes().includes('opacity-100'))).toEqual([true, false])
    const custom = mountSwitch({ showIcon: true, modelValue: true, iconOn: 'mdi mdi-check', iconOff: 'mdi mdi-close' })
    expect(custom.findAll('[data-part="icon"] i').map((i) => i.classes().join(' '))).toEqual(['mdi mdi-close', 'mdi mdi-check'])
    expect(custom.find('[data-part="icon"] svg').exists()).toBe(false)
  })

  it('float right lets the text take the free space', () => {
    expect(mountSwitch({ title: 'T', float: 'right' }).get('[data-part="text"]').classes()).toContain('grow')
    expect(mountSwitch({ title: 'T' }).get('[data-part="text"]').classes()).not.toContain('grow')
  })

  it('switch matches its contract', () => {
    expectContract(ISwitch, 'switch')
  })
})
