import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick, ref } from 'vue'
import { IRadio, IRadioButton, IRadioGroup, IspaElement } from '../src/index.ts'
import { CONTROL_HEIGHT } from '../src/control-size.ts'
import { expectContract } from './contract.ts'

const wrappers: Array<{ unmount(): void }> = []
function mountWith(template: string, state: Record<string, unknown> = {}, plugin: Record<string, unknown> = {}) {
  const w = mount({ components: { IRadio, IRadioButton, IRadioGroup }, setup: () => state, template }, { attachTo: document.body, global: { plugins: [[IspaElement, plugin]] } })
  wrappers.push(w)
  return w
}
const OPTIONS = [{ label: 'Draft', value: 'draft' }, { label: 'Review', value: 'review', disabled: true }, { label: 'Published', value: 'published' }, { label: 'Archived', value: 'archived' }]

afterEach(() => {
  for (const w of wrappers.splice(0)) w.unmount()
  document.body.innerHTML = ''
})

describe('IRadioGroup', () => {
  it('holds one value, from options or from radios in its slot, and shares one name', async () => {
    const status = ref<string | number | null>('draft')
    const onChange = vi.fn()
    const w = mountWith('<IRadioGroup v-model="status" :options="options" aria-label="Status" @change="onChange" />', { status, options: OPTIONS, onChange })
    expect(w.get('[role="radiogroup"]').attributes('aria-label')).toBe('Status')
    const radios = w.findAll<HTMLInputElement>('input[type="radio"]')
    expect(radios.map((radio) => radio.element.checked)).toEqual([true, false, false, false])
    expect(new Set(radios.map((radio) => radio.attributes('name'))).size).toBe(1)
    expect(radios[1]!.attributes('disabled')).toBeDefined()

    await radios[2]!.setValue(true)
    expect(status.value).toBe('published')
    // change carries an event whose target.value is the real value, as ant-design's group does.
    expect(onChange.mock.calls[0]![0].target.value).toBe('published')

    const level = ref(2)
    const slotted = mountWith('<IRadioGroup v-model="level"><IRadio :value="1">One</IRadio><IRadio :value="2">Two</IRadio></IRadioGroup>', { level })
    expect(slotted.findAll<HTMLInputElement>('input').map((radio) => radio.element.checked)).toEqual([false, true])
    await slotted.findAll('input')[0]!.setValue(true)
    // The value keeps its type: a number stays a number.
    expect(level.value).toBe(1)
  })

  it('group arrow keys move and select', async () => {
    const status = ref('draft')
    const w = mountWith('<IRadioGroup v-model="status" :options="options" />', { status, options: OPTIONS })
    const radios = w.findAll<HTMLInputElement>('input')
    radios[0]!.element.focus()

    // Down and Right go to the next enabled option and choose it; the disabled one is skipped.
    await radios[0]!.trigger('keydown', { key: 'ArrowDown' })
    expect(status.value).toBe('published')
    expect(document.activeElement).toBe(radios[2]!.element)
    await radios[2]!.trigger('keydown', { key: 'ArrowRight' })
    expect(status.value).toBe('archived')
    // From the last it wraps to the first; Up and Left go back.
    await radios[3]!.trigger('keydown', { key: 'ArrowDown' })
    expect(status.value).toBe('draft')
    expect(document.activeElement).toBe(radios[0]!.element)
    await radios[0]!.trigger('keydown', { key: 'ArrowUp' })
    expect(status.value).toBe('archived')
    await radios[3]!.trigger('keydown', { key: 'ArrowLeft' })
    expect(status.value).toBe('published')
    // Other keys are left alone.
    await radios[2]!.trigger('keydown', { key: 'a' })
    expect(status.value).toBe('published')
  })

  it('button style renders segments at the control heights, outline or solid', async () => {
    const view = ref('list')
    const w = mountWith('<IRadioGroup v-model="view" option-type="button" :button-style="style" :size="size" :options="[{ label: \'List\', value: \'list\' }, { label: \'Board\', value: \'board\' }]" />', { view, style: ref('solid'), size: ref('base') })
    const segments = w.findAll('[data-part="button"]')
    expect(segments).toHaveLength(2)
    expect(segments[0]!.classes()).toEqual(expect.arrayContaining([CONTROL_HEIGHT.base, 'bg-primary']))
    expect(segments[1]!.classes()).not.toContain('bg-primary')
    await w.findAll('input')[1]!.setValue(true)
    expect(view.value).toBe('board')

    for (const size of ['xs', 'sm', 'base', 'md', 'lg'] as const) {
      const sized = mountWith(`<IRadioGroup model-value="a" size="${size}"><IRadioButton value="a">A</IRadioButton><IRadioButton value="b" disabled>B</IRadioButton></IRadioGroup>`)
      const buttons = sized.findAll('[data-part="button"]')
      expect(buttons[0]!.classes(), size).toContain(CONTROL_HEIGHT[size])
      // Outline is the default style: the chosen segment is not filled.
      expect(buttons[0]!.classes()).not.toContain('bg-primary')
      expect(sized.findAll('input')[1]!.attributes('disabled')).toBeDefined()
    }
  })

  it('a disabled group disables every radio, and a change notifies the form item', async () => {
    const off = mountWith('<IRadioGroup model-value="a" :options="[\'a\', \'b\']" disabled />')
    expect(off.findAll('input').every((radio) => radio.attributes('disabled') !== undefined)).toBe(true)
    const onFieldChange = vi.fn()
    const value = ref('a')
    const w = mountWith('<IRadioGroup v-model="value" :options="[\'a\', \'b\']" />', { value }, { formField: () => ({ onFieldChange, onFieldBlur: () => {} }) })
    await w.findAll('input')[1]!.setValue(true)
    expect(onFieldChange).toHaveBeenCalledOnce()
    value.value = 'a'
    await nextTick()
    expect(w.findAll<HTMLInputElement>('input')[0]!.element.checked).toBe(true)
  })

  it('a radio outside a group follows its checked prop', async () => {
    const w = mountWith('<IRadio :checked="on" value="x" @change="on = true">Alone</IRadio>', { on: ref(false) })
    expect(w.get<HTMLInputElement>('input').element.checked).toBe(false)
    await w.get('input').setValue(true)
    expect(w.get<HTMLInputElement>('input').element.checked).toBe(true)
  })

  it('radio, radio-button and radio-group match their contracts', () => {
    expectContract(IRadio, 'radio')
    expectContract(IRadioButton, 'radio-button')
    expectContract(IRadioGroup, 'radio-group')
  })
})

describe('choice groups and the page display', () => {
  it('are inline-flex unless the page sets a display, which then wins alone', async () => {
    const { IRadioGroup, ICheckboxGroup } = await import('../src/index.ts')
    for (const group of [IRadioGroup, ICheckboxGroup]) {
      expect(mount(group as never, { props: { options: [] } as never }).classes()).toContain('inline-flex')
      const flex = mount(group as never, { props: { options: [] } as never, attrs: { class: 'flex gap-2' } }).classes()
      expect(flex).toContain('flex')
      expect(flex).not.toContain('inline-flex')
    }
  })

  it('a radio group the page stacks in a column keeps its radios at the start edge, as Ant Design did', () => {
    // A row group centres its radios on the cross axis; in a `flex-col` group that axis is horizontal, so
    // centring put every radio in the middle and the last one (no trailing margin) off the others' line.
    const column = mount(IRadioGroup, { props: { options: OPTIONS }, attrs: { class: 'flex flex-col gap-2' } })
    expect(column.classes()).toContain('[&.flex-col]:items-start')
    expect(column.classes()).toContain('flex-col')
  })
})
