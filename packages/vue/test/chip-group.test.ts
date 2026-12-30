import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { IChipGroup, IspaElement } from '../src/index.ts'
import { expectContract } from './contract.ts'

afterEach(() => {
  document.body.innerHTML = ''
})

const options = [
  { value: 'a', label: 'Churches', count: 12 },
  { value: 'b', label: 'Shrines' },
  { value: 'c', label: 'Chapels', disabled: true },
  { value: 'd', label: 'Cathedrals' },
]

const mountIt = (props: Record<string, unknown> = {}) =>
  mount(IChipGroup, { props: { label: 'Type', options, ...props }, attachTo: document.body, global: { plugins: [IspaElement] } })

describe('IChipGroup', () => {
  it('is a fieldset named by a legend, with one radio per option by default', () => {
    const w = mountIt({ name: 'type', modelValue: 'b' })
    expect(w.element.tagName).toBe('FIELDSET')
    expect(w.get('legend').text()).toBe('Type')
    const inputs = w.findAll('input')
    expect(inputs).toHaveLength(4)
    expect(inputs.every((i) => i.attributes('type') === 'radio' && i.attributes('name') === 'type')).toBe(true)
    expect((inputs[1]!.element as HTMLInputElement).checked).toBe(true)
    expect((inputs[0]!.element as HTMLInputElement).checked).toBe(false)
  })

  it('hideLabel keeps the legend for screen readers only', () => {
    expect(mountIt().get('legend').classes()).not.toContain('sr-only')
    expect(mountIt({ hideLabel: true }).get('legend').classes()).toContain('sr-only')
  })

  it('single mode emits the value, not a list, then change', async () => {
    const w = mountIt()
    await w.findAll('input')[3]!.setValue(true)
    expect(w.emitted('update:modelValue')![0]).toEqual(['d'])
    expect(w.emitted('change')![0]).toEqual(['d'])
  })

  it('keeps the type of a numeric value', async () => {
    const w = mountIt({ options: [{ value: 1, label: 'One' }, { value: 2, label: 'Two' }] })
    await w.findAll('input')[1]!.setValue(true)
    expect(w.emitted('update:modelValue')![0]).toEqual([2])
  })

  it('multiple mode uses checkboxes named name[] and emits a list in option order', async () => {
    const w = mountIt({ multiple: true, name: 'type', modelValue: ['d'] })
    const inputs = w.findAll('input')
    expect(inputs.every((i) => i.attributes('type') === 'checkbox' && i.attributes('name') === 'type[]')).toBe(true)
    expect((inputs[3]!.element as HTMLInputElement).checked).toBe(true)
    await inputs[0]!.setValue(true)
    expect(w.emitted('update:modelValue')![0]).toEqual([['a', 'd']])
    await w.setProps({ modelValue: ['a', 'd'] })
    await inputs[3]!.setValue(false)
    expect(w.emitted('update:modelValue')![1]).toEqual([['a']])
  })

  it('multiple mode keeps a value whose option is not there yet', async () => {
    const w = mountIt({ multiple: true, modelValue: ['later', 'd'] })
    await w.findAll('input')[0]!.setValue(true)
    expect(w.emitted('update:modelValue')![0]).toEqual([['later', 'a', 'd']])
  })

  it('a native form posts such a value too, but not one of a disabled group, nor without a name', async () => {
    const posted = async (attributes: string) => {
      const w = mount({ components: { IChipGroup }, setup: () => ({ options }), template: `<form><IChipGroup label="Type" :options="options" ${attributes} /></form>` }, { attachTo: document.body, global: { plugins: [IspaElement] } })
      return [...new FormData(w.element as HTMLFormElement)].map(([name, value]) => `${name}=${String(value)}`)
    }
    expect(await posted(`multiple name="type" :model-value="['later', 7, 'a']"`)).toEqual(['type[]=later', 'type[]=7', 'type[]=a'])
    expect(await posted(`multiple name="type" disabled :model-value="['later', 'a']"`)).toEqual([])
    expect(await posted(`multiple :model-value="['later', 'a']"`)).toEqual([])
    expect(await posted(`name="type" model-value="later"`)).toEqual([])
  })

  it('a disabled option cannot be chosen', async () => {
    const w = mountIt()
    const disabled = w.findAll('input')[2]!
    expect(disabled.attributes('disabled')).toBeDefined()
    await disabled.trigger('change')
    expect(w.emitted('update:modelValue')).toBeUndefined()
  })

  it('shows a tick part and the count as (12)', () => {
    const w = mountIt()
    expect(w.findAll('[data-part="tick"]')).toHaveLength(4)
    const counts = w.findAll('[data-part="count"]')
    expect(counts).toHaveLength(1)
    expect(counts[0]!.text()).toBe('(12)')
    expect(counts[0]!.classes()).toContain('tabular-nums')
  })

  it('wrap off is one row that scrolls sideways with scroll snap', () => {
    const on = mountIt().get('[data-part="list"]')
    expect(on.classes()).toContain('flex-wrap')
    const off = mountIt({ wrap: false }).get('[data-part="list"]')
    expect(off.classes()).toEqual(expect.arrayContaining(['flex-nowrap', 'overflow-x-auto', 'snap-x']))
  })

  it('sm pads the hit area to 44px', () => {
    expect(mountIt().get('[data-part="face"]').classes()).toEqual(expect.arrayContaining(['min-h-(--control-h)', 'pointer-coarse:min-h-11']))
    const sm = mountIt({ size: 'sm' })
    expect(sm.get('[data-part="face"]').classes()).toEqual(expect.arrayContaining(['min-h-(--control-h-sm)', 'pointer-coarse:min-h-9']))
    // 36px chip + 4px above and below, in the clickable label.
    expect(sm.get('[data-part="chip"]').classes()).toContain('py-1')
  })

  it('autoSubmit asks the closest form to submit', async () => {
    const form = document.createElement('form')
    document.body.appendChild(form)
    const submit = vi.fn()
    form.requestSubmit = submit
    const w = mount(IChipGroup, { props: { label: 'Type', options, autoSubmit: true }, attachTo: form, global: { plugins: [IspaElement] } })
    await w.findAll('input')[0]!.setValue(true)
    expect(submit).toHaveBeenCalledTimes(1)
    const quiet = mount(IChipGroup, { props: { label: 'Type', options }, attachTo: form, global: { plugins: [IspaElement] } })
    await quiet.findAll('input')[0]!.setValue(true)
    expect(submit).toHaveBeenCalledTimes(1)
  })

  it('matches its contract', () => {
    expectContract(IChipGroup, 'chip-group')
  })
})
