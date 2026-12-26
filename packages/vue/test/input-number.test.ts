import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick, ref } from 'vue'
import { IInputNumber, IspaElement } from '../src/index.ts'
import { CONTROL_HEIGHT } from '../src/control-size.ts'
import { expectContract } from './contract.ts'

const wrappers: Array<{ unmount(): void }> = []
function mountNumber(props: Record<string, unknown> = {}, plugin: Record<string, unknown> = {}) {
  const w = mount(IInputNumber, { props, attachTo: document.body, global: { plugins: [[IspaElement, plugin]] } })
  wrappers.push(w)
  return w
}
const field = (w: ReturnType<typeof mountNumber>) => w.get<HTMLInputElement>('input')
const last = (w: ReturnType<typeof mountNumber>) => w.emitted('update:modelValue')?.at(-1)?.[0]
async function type(w: ReturnType<typeof mountNumber>, text: string) {
  await field(w).trigger('focus')
  await field(w).setValue(text)
}

afterEach(() => {
  for (const w of wrappers.splice(0)) w.unmount()
  document.body.innerHTML = ''
})

describe('IInputNumber', () => {
  it('holds a number with v-model, and empty is null', async () => {
    const value = ref<number | null>(5)
    const w = mount({ components: { IInputNumber }, setup: () => ({ value }), template: '<IInputNumber v-model="value" />' }, { attachTo: document.body })
    wrappers.push(w)
    const input = w.get<HTMLInputElement>('input')
    expect(input.element.value).toBe('5')
    expect(input.attributes('role')).toBe('spinbutton')
    await input.setValue('12')
    expect(value.value).toBe(12)
    await input.setValue('')
    expect(value.value).toBeNull()
    value.value = 7
    await nextTick()
    expect(input.element.value).toBe('7')
  })

  it('number clamps and keeps precision', async () => {
    const w = mountNumber({ modelValue: 1, min: 0, max: 10, precision: 2 })
    expect(field(w).element.value).toBe('1.00')

    // In range: reported at once, rounded to the precision.
    await type(w, '3.14159')
    expect(last(w)).toBe(3.14)
    // Out of range while typing is not reported; leaving the field clamps it.
    await field(w).setValue('250')
    expect(last(w)).toBe(3.14)
    await field(w).trigger('blur')
    expect(last(w)).toBe(10)
    expect(field(w).element.value).toBe('10.00')

    await type(w, '-4')
    await field(w).trigger('blur')
    expect(last(w)).toBe(0)
    expect(field(w).element.value).toBe('0.00')

    // Text that is not a number goes back to the last value.
    await type(w, 'abc')
    await field(w).trigger('blur')
    expect(field(w).element.value).toBe('0.00')
    // No binary noise: 0.1 + 0.2 is 0.3.
    const money = mountNumber({ modelValue: 0.1, step: 0.2, precision: 1 })
    await field(money).trigger('keydown', { key: 'ArrowUp' })
    expect(last(money)).toBe(0.3)
  })

  it('arrow keys and the buttons step, Shift steps by ten, and the ends stop', async () => {
    const w = mountNumber({ modelValue: 5, min: 0, max: 20, step: 5 })
    await field(w).trigger('keydown', { key: 'ArrowUp' })
    expect(last(w)).toBe(10)
    await field(w).trigger('keydown', { key: 'ArrowUp', shiftKey: true })
    expect(last(w)).toBe(20)
    await w.setProps({ modelValue: 20 })
    expect(w.get('[data-part="up"]').attributes('disabled')).toBeDefined()
    await w.get('[data-part="down"]').trigger('click')
    expect(last(w)).toBe(15)
    expect(w.emitted('step')!.at(-1)).toEqual([15, { offset: 5, type: 'down' }])
    // The buttons are for the pointer, not tab stops.
    expect(w.get('[data-part="up"]').attributes('tabindex')).toBe('-1')

    // A step with decimals keeps them; from empty the first step lands on the minimum, or one step from zero.
    const fine = mountNumber({ modelValue: 1, step: 0.01 })
    await field(fine).trigger('keydown', { key: 'ArrowUp' })
    expect(last(fine)).toBe(1.01)
    const empty = mountNumber({ modelValue: null, min: 3 })
    await field(empty).trigger('keydown', { key: 'ArrowUp' })
    expect(last(empty)).toBe(3)
    const free = mountNumber({ modelValue: null })
    await field(free).trigger('keydown', { key: 'ArrowDown' })
    expect(last(free)).toBe(-1)

    // keyboard false and readonly leave the value alone; controls false and disabled show no buttons.
    const still = mountNumber({ modelValue: 1, keyboard: false })
    await field(still).trigger('keydown', { key: 'ArrowUp' })
    expect(still.emitted('update:modelValue')).toBeUndefined()
    expect(mountNumber({ modelValue: 1, controls: false }).find('[data-part="controls"]').exists()).toBe(false)
    expect(mountNumber({ modelValue: 1, disabled: true }).find('[data-part="controls"]').exists()).toBe(false)
  })

  it('formatter shows the value, parser reads it back', async () => {
    const formatter = (value: number | string) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + ' đ'
    const parser = (text: string) => text.replace(/[^\d.-]/g, '')
    const w = mountNumber({ modelValue: 1250000, formatter, parser })
    expect(field(w).element.value).toBe('1,250,000 đ')
    await type(w, '2,000 đ')
    expect(last(w)).toBe(2000)
    await field(w).trigger('blur')
    expect(field(w).element.value).toBe('2,000 đ')

    // A formatter without a parser: the plain number is edited, the formatted one shown on leaving.
    const percent = mountNumber({ modelValue: 40, formatter: (value: number | string) => `${value}%` })
    expect(field(percent).element.value).toBe('40%')
    await field(percent).trigger('focus')
    expect(field(percent).element.value).toBe('40')
    await field(percent).setValue('55')
    await field(percent).trigger('blur')
    expect(field(percent).element.value).toBe('55%')
  })

  it('notifies the form item on change and blur', async () => {
    const onFieldChange = vi.fn()
    const onFieldBlur = vi.fn()
    const w = mountNumber({ modelValue: 1 }, { formField: () => ({ onFieldChange, onFieldBlur }) })
    await type(w, '2')
    expect(onFieldChange).toHaveBeenCalledOnce()
    // The same number again is not a change.
    await field(w).setValue('2.0')
    expect(onFieldChange).toHaveBeenCalledOnce()
    await field(w).trigger('blur')
    expect(onFieldBlur).toHaveBeenCalledOnce()
    await field(w).trigger('keydown', { key: 'ArrowUp' })
    expect(onFieldChange).toHaveBeenCalledTimes(2)
  })

  it('names its range for assistive technology and settles on Enter', async () => {
    const w = mountNumber({ modelValue: 4, min: 1, max: 9 })
    expect(field(w).attributes()).toMatchObject({ 'aria-valuenow': '4', 'aria-valuemin': '1', 'aria-valuemax': '9', inputmode: 'decimal' })
    await type(w, '40')
    await field(w).trigger('keydown', { key: 'Enter' })
    expect(last(w)).toBe(9)
    expect(w.emitted('pressEnter')).toHaveLength(1)
    // An open range has no bounds to announce.
    expect(field(mountNumber({ modelValue: 4 })).attributes('aria-valuemin')).toBeUndefined()
  })

  it('has the control heights of its contract and addons', () => {
    for (const size of ['xs', 'sm', 'base', 'md', 'lg'] as const) expect(mountNumber({ size }).classes(), size).toContain(CONTROL_HEIGHT[size])
    expect(mountNumber().classes()).toContain('h-(--control-h)')
    expect(mountNumber({ addonAfter: 'kg' }).get('[data-part="addon-after"]').text()).toBe('kg')
    // 90px wide, unless the page sets a width.
    expect(mountNumber().classes()).toContain('w-[90px]')
    const wide = mount(IInputNumber, { attrs: { class: 'w-full' } })
    expect(wide.classes()).toContain('w-full')
    expect(wide.classes()).not.toContain('w-[90px]')
  })

  it('input-number matches its contract', () => {
    expectContract(IInputNumber, 'input-number')
  })

  it('a value the page resets while the field has the focus replaces the text and does not come back on blur', async () => {
    const value = ref<number | null>(null)
    const w = mount({ components: { IInputNumber }, setup: () => ({ value }), template: '<IInputNumber v-model="value" :precision="2" />' }, { attachTo: document.body })
    wrappers.push(w)
    const input = w.get<HTMLInputElement>('input')
    await input.trigger('focus')
    // Typed text stays as typed, also when it is not yet in its final form.
    await input.setValue('5.0')
    expect(value.value).toBe(5)
    expect(input.element.value).toBe('5.0')
    value.value = null
    await nextTick()
    expect(input.element.value).toBe('')
    await input.trigger('blur')
    expect(value.value).toBeNull()
  })

  it('rounds numbers that are written with an exponent', async () => {
    const w = mountNumber({ precision: 2 })
    await type(w, '0.0000001')
    await field(w).trigger('blur')
    expect(last(w)).toBe(0)
    expect(field(w).element.value).toBe('0.00')
  })
})
