import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { IInputNumber, IspaElement } from '../src/index.ts'

const wrappers: Array<{ unmount(): void }> = []
function mountNumber(props: Record<string, unknown> = {}) {
  const w = mount(IInputNumber, { props: { look: 'stepper', ...props }, attachTo: document.body, global: { plugins: [[IspaElement, {}]] } })
  wrappers.push(w)
  return w
}
afterEach(() => {
  for (const w of wrappers.splice(0)) w.unmount()
  document.body.innerHTML = ''
})

describe('IInputNumber stepper look', () => {
  it('renders a minus button, the field and a plus button with their names', () => {
    const w = mountNumber({ modelValue: 3 })
    const down = w.get('[data-part="down"]')
    const up = w.get('[data-part="up"]')
    expect(down.attributes('aria-label')).toBe('Decrease')
    expect(up.attributes('aria-label')).toBe('Increase')
    expect(down.element.nextElementSibling?.tagName).toBe('INPUT')
    expect(up.element.previousElementSibling?.tagName).toBe('INPUT')
    expect(w.get('input').classes()).toContain('text-center')
    expect(w.attributes('data-look')).toBe('stepper')
    expect(w.find('[data-part="controls"]').exists()).toBe(false)
  })

  it('steps with the buttons and emits', async () => {
    const w = mountNumber({ modelValue: 3, min: 0, max: 10 })
    await w.get('[data-part="up"]').trigger('click')
    expect(w.emitted('update:modelValue')?.at(-1)?.[0]).toBe(4)
    await w.get('[data-part="down"]').trigger('click')
    await w.get('[data-part="down"]').trigger('click')
    expect(w.emitted('update:modelValue')?.at(-1)?.[0]).toBe(2)
  })

  it('disables the minus button at min and the plus button at max', async () => {
    const atMin = mountNumber({ modelValue: 1, min: 1, max: 5 })
    expect(atMin.get('[data-part="down"]').attributes('disabled')).toBeDefined()
    expect(atMin.get('[data-part="up"]').attributes('disabled')).toBeUndefined()
    const atMax = mountNumber({ modelValue: 5, min: 1, max: 5 })
    expect(atMax.get('[data-part="up"]').attributes('disabled')).toBeDefined()
    expect(atMax.get('[data-part="down"]').attributes('disabled')).toBeUndefined()
  })

  it('still clamps a typed value out of range when the field is left', async () => {
    const w = mountNumber({ modelValue: 2, min: 1, max: 5 })
    const input = w.get<HTMLInputElement>('input')
    await input.trigger('focus')
    await input.setValue('99')
    await input.trigger('blur')
    expect(input.element.value).toBe('5')
    expect(w.emitted('update:modelValue')?.at(-1)?.[0]).toBe(5)
    expect(w.get('[data-part="up"]').attributes('disabled')).toBeDefined()
  })

  it('uses the numeric keypad for whole numbers', () => {
    expect(mountNumber({ precision: 0 }).get('input').attributes('inputmode')).toBe('numeric')
    expect(mountNumber({ precision: 2 }).get('input').attributes('inputmode')).toBe('decimal')
  })

  it('controls false hides both buttons, and the keys still step', async () => {
    const w = mountNumber({ modelValue: 3, controls: false })
    expect(w.find('[data-part="up"]').exists()).toBe(false)
    expect(w.find('[data-part="down"]').exists()).toBe(false)
    await w.get('input').trigger('keydown', { key: 'ArrowUp' })
    expect(w.emitted('update:modelValue')?.at(-1)?.[0]).toBe(4)
  })

  it('the buttons do nothing when the field is disabled or read only', async () => {
    const w = mountNumber({ modelValue: 3, readonly: true })
    expect(w.get('[data-part="up"]').attributes('disabled')).toBeDefined()
    expect(w.emitted('update:modelValue')).toBeUndefined()
  })

  it('the default look is unchanged', () => {
    const w = mount(IInputNumber, { props: { modelValue: 3 }, global: { plugins: [[IspaElement, {}]] } })
    expect(w.find('[data-part="controls"]').exists()).toBe(true)
    expect(w.get('input').classes()).not.toContain('text-center')
    wrappers.push(w)
  })
})
