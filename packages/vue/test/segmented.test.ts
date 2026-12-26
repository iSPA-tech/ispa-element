import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, reactive, ref } from 'vue'
import { IForm, IFormItem, ISegmented } from '../src/index.ts'
import { expectContract } from './contract.ts'

const OPTIONS = [
  { label: 'Day', value: 'day' },
  { label: 'Week', value: 'week' },
  { label: 'Month', value: 'month' },
]

// jsdom has no layout: every option reports a rectangle from its position in the group.
function fakeLayout() {
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    const index = this.getAttribute('role') === 'radio' ? Array.from(this.parentElement!.querySelectorAll('[role="radio"]')).indexOf(this) : -1
    const left = index < 0 ? 100 : 104 + index * 80
    const width = index < 0 ? 248 : 60 + index * 10
    return { left, width, top: 0, right: left + width, bottom: 36, height: 36, x: left, y: 0, toJSON: () => ({}) } as DOMRect
  })
}

function mountGroup({ modelValue, ...props }: Record<string, unknown> = {}) {
  // `modelValue` only seeds the v-model: left in the bound props it would override it.
  const value = ref<string | number | null>((modelValue as string) ?? 'day')
  const onChange = vi.fn()
  const w = mount(
    {
      components: { ISegmented },
      setup: () => ({ value, props, onChange }),
      template: '<ISegmented v-model="value" aria-label="Period" v-bind="props" @change="onChange" />',
    },
    { attachTo: document.body },
  )
  const radios = () => w.findAll('[role="radio"]')
  const checked = () => radios().map((r) => r.attributes('aria-checked'))
  const tabStops = () => radios().map((r) => r.attributes('tabindex'))
  return { w, value, onChange, radios, checked, tabStops }
}

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

describe('ISegmented', () => {
  it('compares values as text and emits the value of the option', async () => {
    const w = mount(ISegmented, { props: { modelValue: '2', options: [{ label: 'One', value: 1 }, { label: 'Two', value: 2 }] } })
    const radios = w.findAll('[role="radio"]')
    expect(radios.map((r) => r.attributes('aria-checked'))).toEqual(['false', 'true'])
    await radios[1]!.trigger('click')
    expect(w.emitted('change')).toBeUndefined()
    await radios[0]!.trigger('click')
    expect(w.emitted('change')).toEqual([[1]])
  })
  it('renders a radio group with one tab stop on the chosen option', () => {
    const { w, radios, checked, tabStops } = mountGroup({ options: OPTIONS, modelValue: 'week' })
    const group = w.get('[role="radiogroup"]')
    expect(group.attributes('aria-label')).toBe('Period')
    expect(radios().map((r) => r.text())).toEqual(['Day', 'Week', 'Month'])
    expect(radios().every((r) => r.element.tagName === 'BUTTON' && r.attributes('type') === 'button')).toBe(true)
    expect(checked()).toEqual(['false', 'true', 'false'])
    expect(tabStops()).toEqual(['-1', '0', '-1'])
  })

  it('arrow keys move selection and focus', async () => {
    const { value, onChange, radios, checked, tabStops } = mountGroup({ options: OPTIONS })
    ;(radios()[0]!.element as HTMLElement).focus()
    await radios()[0]!.trigger('keydown', { key: 'ArrowRight' })
    expect(value.value).toBe('week')
    expect(checked()).toEqual(['false', 'true', 'false'])
    expect(tabStops()).toEqual(['-1', '0', '-1'])
    expect(document.activeElement).toBe(radios()[1]!.element)
    expect(onChange).toHaveBeenLastCalledWith('week')

    await radios()[1]!.trigger('keydown', { key: 'ArrowDown' })
    expect(value.value).toBe('month')
    // Wraps past the end, and back.
    await radios()[2]!.trigger('keydown', { key: 'ArrowRight' })
    expect(value.value).toBe('day')
    expect(document.activeElement).toBe(radios()[0]!.element)
    await radios()[0]!.trigger('keydown', { key: 'ArrowLeft' })
    expect(value.value).toBe('month')
    await radios()[2]!.trigger('keydown', { key: 'ArrowUp' })
    expect(value.value).toBe('week')

    await radios()[1]!.trigger('keydown', { key: 'End' })
    expect(value.value).toBe('month')
    await radios()[2]!.trigger('keydown', { key: 'Home' })
    expect(value.value).toBe('day')
    expect(document.activeElement).toBe(radios()[0]!.element)
    expect(onChange).toHaveBeenCalledTimes(7)
  })

  it('prevents the default action only for the keys it handles', async () => {
    const { radios } = mountGroup({ options: OPTIONS })
    const handled = new KeyboardEvent('keydown', { key: 'ArrowRight', cancelable: true, bubbles: true })
    radios()[0]!.element.dispatchEvent(handled)
    expect(handled.defaultPrevented).toBe(true)
    const other = new KeyboardEvent('keydown', { key: 'Tab', cancelable: true, bubbles: true })
    radios()[0]!.element.dispatchEvent(other)
    expect(other.defaultPrevented).toBe(false)
  })

  it('disabled option is skipped', async () => {
    const options = [
      { label: 'Day', value: 'day' },
      { label: 'Week', value: 'week', disabled: true },
      { label: 'Month', value: 'month' },
      { label: 'Year', value: 'year', disabled: true },
    ]
    const { value, onChange, radios } = mountGroup({ options })
    expect(radios()[1]!.attributes('aria-disabled')).toBe('true')
    await radios()[0]!.trigger('keydown', { key: 'ArrowRight' })
    expect(value.value).toBe('month')
    // Wrapping forward passes the disabled last option; End lands on the last enabled one.
    await radios()[2]!.trigger('keydown', { key: 'ArrowRight' })
    expect(value.value).toBe('day')
    await radios()[0]!.trigger('keydown', { key: 'End' })
    expect(value.value).toBe('month')
    await radios()[2]!.trigger('keydown', { key: 'ArrowLeft' })
    expect(value.value).toBe('day')

    // A click on a disabled option does nothing.
    onChange.mockClear()
    await radios()[1]!.trigger('click')
    expect(value.value).toBe('day')
    expect(onChange).not.toHaveBeenCalled()
  })

  it('a click selects, and choosing the chosen option emits nothing', async () => {
    const { value, onChange, radios } = mountGroup({ options: OPTIONS })
    await radios()[2]!.trigger('click')
    expect(value.value).toBe('month')
    expect(onChange).toHaveBeenCalledExactlyOnceWith('month')
    await radios()[2]!.trigger('click')
    expect(onChange).toHaveBeenCalledOnce()
  })

  it('indicator vars set on mount', async () => {
    fakeLayout()
    const { w, value } = mountGroup({ options: OPTIONS, modelValue: 'week' })
    await w.vm.$nextTick()
    const indicator = w.get('[data-part="indicator"]').element as HTMLElement
    // Track starts at 100; the second option starts at 184 and is 70 wide.
    expect(indicator.style.getPropertyValue('--x')).toBe('84px')
    expect(indicator.style.getPropertyValue('--w')).toBe('70px')
    expect(indicator.hidden).toBe(false)
    expect(indicator.getAttribute('aria-hidden')).toBe('true')

    value.value = 'month'
    await w.vm.$nextTick()
    await w.vm.$nextTick()
    expect(indicator.style.getPropertyValue('--x')).toBe('164px')
    expect(indicator.style.getPropertyValue('--w')).toBe('80px')
    // At rest the indicator is not scaled: it renders exactly as one sized by its width.
    expect(indicator.style.getPropertyValue('--sx')).toBe('1')
  })

  it('moves the indicator with the selection curve, and not on first placement or under reduced motion', () => {
    const { w } = mountGroup({ options: OPTIONS })
    expect(w.get('[data-part="indicator"]').classes()).toEqual(
      expect.arrayContaining([
        'translate-x-(--x)',
        'w-(--w)',
        'origin-left',
        'scale-x-(--sx)',
        'data-ready:transition-[translate,scale]',
        'duration-base',
        'ease-selection',
        'motion-reduce:transition-none',
      ]),
    )
  })

  it('re-measures when the group resizes and stops observing on unmount', async () => {
    fakeLayout()
    let fire: () => void = () => {}
    const disconnect = vi.fn()
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(cb: () => void) {
          fire = cb
        }
        observe() {}
        disconnect = disconnect
      },
    )
    const { w } = mountGroup({ options: OPTIONS, modelValue: 'week' })
    await w.vm.$nextTick()
    const indicator = w.get('[data-part="indicator"]').element as HTMLElement
    indicator.style.setProperty('--x', '0px')
    fire()
    expect(indicator.style.getPropertyValue('--x')).toBe('84px')
    w.unmount()
    expect(disconnect).toHaveBeenCalledOnce()
  })

  it('hides the indicator and gives the first enabled option the tab stop when nothing matches', async () => {
    const options = [{ label: 'Day', value: 'day', disabled: true }, ...OPTIONS.slice(1)]
    const { w, checked, tabStops } = mountGroup({ options, modelValue: 'nope' })
    await w.vm.$nextTick()
    expect(checked()).toEqual(['false', 'false', 'false'])
    expect(tabStops()).toEqual(['-1', '0', '-1'])
    expect((w.get('[data-part="indicator"]').element as HTMLElement).hidden).toBe(true)
  })

  it('sizes the options and warns in development outside two to five options', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    // Footprint 32px by default, 36px md and 28px sm, the heights of i-button: the track padding plus the option height.
    const base = mountGroup({ options: OPTIONS })
    expect(base.radios()[0]!.classes()).toEqual(expect.arrayContaining(['h-[calc(var(--control-h)-8px)]', 'text-sm']))
    expect(base.w.get('[role="radiogroup"]').classes()).toContain('p-1')
    const md = mountGroup({ options: OPTIONS, size: 'md' })
    expect(md.radios()[0]!.classes()).toEqual(expect.arrayContaining(['h-[calc(var(--control-h-md)-8px)]', 'text-sm']))
    expect(md.w.get('[role="radiogroup"]').classes()).toContain('p-1')
    expect(md.w.get('[data-part="indicator"]').classes()).toContain('inset-y-1')
    const sm = mountGroup({ options: OPTIONS, size: 'sm' })
    expect(sm.radios()[0]!.classes()).toEqual(expect.arrayContaining(['h-[calc(var(--control-h-sm)-4px)]', 'text-xs']))
    expect(sm.w.get('[role="radiogroup"]').classes()).toContain('p-0.5')
    expect(sm.w.get('[data-part="indicator"]').classes()).toContain('inset-y-0.5')
    expect(warn).not.toHaveBeenCalled()
    mountGroup({ options: OPTIONS.slice(0, 1) })
    mountGroup({ options: [...OPTIONS, ...OPTIONS].map((o, i) => ({ ...o, value: i })) })
    expect(warn).toHaveBeenCalledTimes(2)
    expect(String(warn.mock.calls[0]![0])).toContain('2 to 5 options')
  })

  it('has the five control sizes, and an unknown one is base', () => {
    const classes = (size: string) => {
      const { w, radios } = mountGroup({ options: OPTIONS, size })
      return [w.get('[role="radiogroup"]').classes().find((c) => /^p-/.test(c)), radios()[0]!.classes().find((c) => c.startsWith('h-'))]
    }
    expect(classes('xs')).toEqual(['p-0.5', 'h-[calc(var(--control-h-xs)-4px)]'])
    expect(classes('lg')).toEqual(['p-1', 'h-[calc(var(--control-h-lg)-8px)]'])
    expect(classes('huge')).toEqual(classes('base'))
  })

  it('segmented matches its contract', () => {
    expectContract(ISegmented, 'segmented')
  })
})

describe('ISegmented in a form item', () => {
  it('takes its name from the label, validates on blur and then on change', async () => {
    const model = reactive({ plan: null as string | null })
    const options = [{ label: 'A', value: 'a' }, { label: 'B', value: 'b' }]
    const w = mount(
      defineComponent({
        components: { IForm, IFormItem, ISegmented },
        setup: () => ({ model, options }),
        template: `<IForm :model="model"><IFormItem label="Plan" name="plan" required><ISegmented v-model="model.plan" :options="options" /></IFormItem></IForm>`,
      }),
      { attachTo: document.body },
    )
    const group = w.get('[role="radiogroup"]')
    expect(group.attributes('aria-labelledby')).toBe(w.get('[data-part="label"]').attributes('id'))
    await group.trigger('focusout')
    for (let i = 0; i < 6; i++) await new Promise((r) => setTimeout(r))
    expect(group.attributes('aria-invalid')).toBe('true')
    expect(group.classes()).toContain('ring-danger')
    await w.findAll('[role="radio"]')[1]!.trigger('click')
    for (let i = 0; i < 6; i++) await new Promise((r) => setTimeout(r))
    expect(group.attributes('aria-invalid')).toBeUndefined()
    w.unmount()
  })
})
