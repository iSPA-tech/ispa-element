import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick, ref } from 'vue'
import { ICheckbox, ICheckboxGroup, IspaElement } from '../src/index.ts'
import { expectContract } from './contract.ts'

const wrappers: Array<{ unmount(): void }> = []
function mountWith(template: string, state: Record<string, unknown>, plugin: Record<string, unknown> = {}) {
  const w = mount({ components: { ICheckbox, ICheckboxGroup }, setup: () => state, template }, { attachTo: document.body, global: { plugins: [[IspaElement, plugin]] } })
  wrappers.push(w)
  return w
}

afterEach(() => {
  for (const w of wrappers.splice(0)) w.unmount()
  document.body.innerHTML = ''
})

describe('ICheckbox', () => {
  it('holds a boolean with v-model and emits change with the native event, as ant-design does', async () => {
    const checked = ref(false)
    const onChange = vi.fn()
    const w = mountWith('<ICheckbox v-model="checked" @change="onChange">Remember me</ICheckbox>', { checked, onChange })
    const box = w.get<HTMLInputElement>('input[type="checkbox"]')
    expect(box.element.checked).toBe(false)
    expect(w.get('label').text()).toBe('Remember me')

    await box.setValue(true)
    expect(checked.value).toBe(true)
    expect((onChange.mock.calls[0]![0] as Event & { target: HTMLInputElement }).target.checked).toBe(true)

    checked.value = false
    await nextTick()
    expect(box.element.checked).toBe(false)
  })

  it('indeterminate is announced as mixed', async () => {
    const state = { checked: ref(false), some: ref(true) }
    const w = mountWith('<ICheckbox v-model="checked" :indeterminate="some">All</ICheckbox>', state)
    const box = w.get<HTMLInputElement>('input')
    expect(box.attributes('aria-checked')).toBe('mixed')
    expect(box.element.indeterminate).toBe(true)
    // Choosing it settles the state: the page turns indeterminate off, and the box is plainly checked.
    await box.setValue(true)
    state.some.value = false
    await nextTick()
    expect(box.attributes('aria-checked')).toBeUndefined()
    expect(box.element.indeterminate).toBe(false)
    expect(box.element.checked).toBe(true)
  })

  it('disabled cannot change, and notifies the form item on change', async () => {
    const onFieldChange = vi.fn()
    const checked = ref(false)
    const w = mountWith('<ICheckbox v-model="checked" :disabled="off">Agree</ICheckbox>', { checked, off: ref(false) }, { formField: () => ({ onFieldChange, onFieldBlur: () => {} }) })
    await w.get('input').setValue(true)
    expect(onFieldChange).toHaveBeenCalledOnce()
    const disabled = mountWith('<ICheckbox :model-value="true" disabled>Locked</ICheckbox>', {})
    expect(disabled.get('input').attributes('disabled')).toBeDefined()
    expect(disabled.get('label').classes()).toContain('cursor-not-allowed')
  })

  it('a group holds the chosen values, from options or from checkboxes in its slot', async () => {
    const chosen = ref<Array<string | number>>(['a'])
    const onChange = vi.fn()
    const options = [{ label: 'Apple', value: 'a' }, { label: 'Banana', value: 'b' }, { label: 'Cherry', value: 'c', disabled: true }, 'plain']
    const w = mountWith('<ICheckboxGroup v-model="chosen" :options="options" aria-label="Fruit" @change="onChange" />', { chosen, options, onChange })
    expect(w.get('[role="group"]').attributes('aria-label')).toBe('Fruit')
    const boxes = w.findAll<HTMLInputElement>('input')
    expect(boxes.map((box) => box.element.checked)).toEqual([true, false, false, false])
    expect(boxes[2]!.attributes('disabled')).toBeDefined()
    expect(w.findAll('label').map((label) => label.text())).toEqual(['Apple', 'Banana', 'Cherry', 'plain'])

    await boxes[1]!.setValue(true)
    expect(chosen.value).toEqual(['a', 'b'])
    // change carries the values, as ant-design's group does.
    expect(onChange).toHaveBeenLastCalledWith(['a', 'b'])
    await boxes[0]!.setValue(false)
    expect(chosen.value).toEqual(['b'])

    const picked = ref<number[]>([2])
    const slotted = mountWith('<ICheckboxGroup v-model="picked"><ICheckbox :value="1">One</ICheckbox><ICheckbox :value="2">Two</ICheckbox></ICheckboxGroup>', { picked })
    expect(slotted.findAll<HTMLInputElement>('input').map((box) => box.element.checked)).toEqual([false, true])
    await slotted.findAll('input')[0]!.setValue(true)
    expect(picked.value).toEqual([2, 1])
    // A disabled group disables every box.
    const off = mountWith('<ICheckboxGroup :model-value="[]" :options="[1, 2]" disabled />', {})
    expect(off.findAll('input').every((box) => box.attributes('disabled') !== undefined)).toBe(true)
  })

  it('checkbox and checkbox-group match their contracts', () => {
    expectContract(ICheckbox, 'checkbox')
    expectContract(ICheckboxGroup, 'checkbox-group')
  })
})
