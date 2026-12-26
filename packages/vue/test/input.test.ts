import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { h, nextTick, ref } from 'vue'
import { CONTROL_HEIGHT_PX, IButton, IInput, IspaElement } from '../src/index.ts'
import { CONTROL_HEIGHT } from '../src/control-size.ts'
import { expectContract } from './contract.ts'

const wrappers: Array<{ unmount(): void }> = []
function mountInput(props: Record<string, unknown> = {}, options: { attrs?: Record<string, unknown>; slots?: Record<string, unknown>; plugin?: Record<string, unknown> } = {}) {
  const w = mount(IInput, { props, attrs: options.attrs, slots: options.slots as never, attachTo: document.body, global: { plugins: [[IspaElement, options.plugin ?? {}]] } })
  wrappers.push(w)
  return w
}
const field = (w: ReturnType<typeof mountInput>) => w.get<HTMLInputElement>('input')

afterEach(() => {
  for (const w of wrappers.splice(0)) w.unmount()
  document.body.innerHTML = ''
})

describe('IInput', () => {
  it('holds the value with v-model and emits change with the native event', async () => {
    const value = ref('one')
    const onChange = vi.fn()
    const w = mount({ components: { IInput }, setup: () => ({ value, onChange }), template: '<IInput v-model="value" placeholder="Name" @change="onChange" />' })
    wrappers.push(w)
    const input = w.get<HTMLInputElement>('input')
    expect(input.element.value).toBe('one')
    expect(input.attributes('placeholder')).toBe('Name')

    await input.setValue('two')
    expect(value.value).toBe('two')
    expect(onChange).toHaveBeenCalledOnce()
    expect((onChange.mock.calls[0]![0] as Event).target).toBe(input.element)

    value.value = 'three'
    await nextTick()
    expect(input.element.value).toBe('three')
  })

  it('starts from defaultValue when no value is bound', () => {
    expect(field(mountInput({ defaultValue: 'draft' })).element.value).toBe('draft')
    expect(field(mountInput({ defaultValue: 'draft', modelValue: 'kept' })).element.value).toBe('kept')
  })

  it('notifies the form item on change and blur', async () => {
    const onFieldChange = vi.fn()
    const onFieldBlur = vi.fn()
    // The shape of the 0.x Form.useInjectFormItemContext(): called once, in setup.
    const formField = vi.fn(() => ({ onFieldChange, onFieldBlur, id: { value: 'form_item_name' } }))
    const w = mountInput({ modelValue: '' }, { plugin: { formField } })
    expect(formField).toHaveBeenCalledOnce()
    // The form item's label points at the id it hands out.
    expect(field(w).attributes('id')).toBe('form_item_name')

    await field(w).setValue('a')
    expect(onFieldChange).toHaveBeenCalledOnce()
    expect(onFieldBlur).not.toHaveBeenCalled()
    await field(w).trigger('blur')
    expect(onFieldBlur).toHaveBeenCalledOnce()

    // Clearing is a change too.
    const clearable = mountInput({ modelValue: 'x', allowClear: true }, { plugin: { formField } })
    await clearable.get('[data-part="clear"]').trigger('click')
    expect(onFieldChange).toHaveBeenCalledTimes(2)
  })

  it('shows the state of the form item, and the status prop wins', () => {
    const formField = () => ({ onFieldChange: () => {}, onFieldBlur: () => {}, status: { value: 'error' } })
    expect(mountInput({}, { plugin: { formField } }).get('[data-part="field"]').classes()).toContain('inset-ring-danger')
    expect(mountInput({ status: 'warning' }, { plugin: { formField } }).get('[data-part="field"]').classes()).toContain('inset-ring-warning')
    expect(field(mountInput({ status: 'error' })).attributes('aria-invalid')).toBe('true')
  })

  it('password toggle keeps caret', async () => {
    const w = mountInput({ modelValue: 'secret-word', type: 'password' })
    const input = field(w)
    expect(input.attributes('type')).toBe('password')
    input.element.focus()
    input.element.setSelectionRange(3, 6)

    const toggle = w.get('[data-part="visibility"]')
    expect(toggle.attributes('aria-pressed')).toBe('false')
    await toggle.trigger('click')
    await nextTick()
    expect(input.attributes('type')).toBe('text')
    expect(toggle.attributes('aria-pressed')).toBe('true')
    expect(document.activeElement).toBe(input.element)
    expect([input.element.selectionStart, input.element.selectionEnd]).toEqual([3, 6])

    await toggle.trigger('click')
    await nextTick()
    expect(input.attributes('type')).toBe('password')
    expect([input.element.selectionStart, input.element.selectionEnd]).toEqual([3, 6])
    // visibilityToggle false leaves the button out.
    expect(mountInput({ type: 'password', visibilityToggle: false }).find('[data-part="visibility"]').exists()).toBe(false)
  })

  it('search emits search on Enter', async () => {
    const w = mountInput({ modelValue: 'tea', type: 'search', allowClear: true })
    await field(w).trigger('keydown', { key: 'Enter' })
    expect(w.emitted('search')![0]![0]).toBe('tea')
    expect(w.emitted('pressEnter')).toHaveLength(1)

    // The button searches as well, and clearing searches for nothing.
    await w.get('[data-part="search"]').trigger('click')
    expect(w.emitted('search')![1]![0]).toBe('tea')
    await w.get('[data-part="clear"]').trigger('click')
    expect(w.emitted('search')![2]![0]).toBe('')
    expect(w.emitted('update:modelValue')!.at(-1)).toEqual([''])

    // A plain input reports Enter but does not search.
    const plain = mountInput({ modelValue: 'tea' })
    await field(plain).trigger('keydown', { key: 'Enter' })
    expect(plain.emitted('pressEnter')).toHaveLength(1)
    expect(plain.emitted('search')).toBeUndefined()
    // While an input method composes, Enter confirms the composition and is not a search.
    await field(w).trigger('compositionstart')
    await field(w).trigger('keydown', { key: 'Enter', isComposing: true })
    expect(w.emitted('search')).toHaveLength(3)
  })

  it('showCount counts graphemes', async () => {
    // A family emoji is one grapheme made of seven code points; "é" here is e plus a combining accent.
    const family = '\u{1F468}‍\u{1F469}‍\u{1F467}'
    const w = mountInput({ modelValue: `é${family}a`, showCount: true, maxlength: 20 })
    expect(w.get('[data-part="count"]').text()).toBe('3 / 20')
    expect(field(w).attributes('maxlength')).toBe('20')
    await w.setProps({ maxlength: undefined, modelValue: 'Việt' })
    expect(w.get('[data-part="count"]').text()).toBe('4')
    expect(mountInput({ modelValue: 'abc' }).find('[data-part="count"]').exists()).toBe(false)
  })

  it('clear shows only with a value on an editable field, keeps the focus and is not a tab stop', async () => {
    const w = mountInput({ modelValue: 'text', allowClear: true })
    const clear = w.get('[data-part="clear"]')
    expect(clear.attributes('tabindex')).toBe('-1')
    expect(clear.attributes('aria-label')).toBe('Clear')
    await clear.trigger('click')
    expect(w.emitted('update:modelValue')![0]).toEqual([''])
    expect(document.activeElement).toBe(field(w).element)
    await w.setProps({ modelValue: '' })
    expect(w.find('[data-part="clear"]').exists()).toBe(false)
    for (const state of [{ disabled: true }, { readonly: true }]) expect(mountInput({ modelValue: 'text', allowClear: true, ...state }).find('[data-part="clear"]').exists()).toBe(false)
  })

  it('renders prefix, suffix and addons, from slots or text', () => {
    const w = mountInput({ addonBefore: 'https://', addonAfter: '.vn' }, { slots: { prefix: () => h('b', 'P'), suffix: () => h('i', 'S') } })
    expect(w.get('[data-part="addon-before"]').text()).toBe('https://')
    expect(w.get('[data-part="addon-after"]').text()).toBe('.vn')
    expect(w.get('[data-part="prefix"]').html()).toContain('<b>P</b>')
    expect(w.get('[data-part="suffix"]').html()).toContain('<i>S</i>')
    const slotted = mountInput({}, { slots: { addonAfter: () => h('button', 'Go') } })
    expect(slotted.get('[data-part="addon-after"]').html()).toContain('<button>Go</button>')
  })

  it('sends class and style to the root and every other attribute to the input', () => {
    const onKeydown = vi.fn()
    const w = mountInput({}, { attrs: { class: 'w-40', autocomplete: 'off', inputmode: 'numeric', 'data-testid': 'name', 'aria-label': 'Name', onKeydown } })
    expect(w.classes()).toContain('w-40')
    const input = field(w)
    expect(input.attributes()).toMatchObject({ autocomplete: 'off', inputmode: 'numeric', 'data-testid': 'name', 'aria-label': 'Name' })
    input.trigger('keydown', { key: 'a' })
    expect(onKeydown).toHaveBeenCalledOnce()
  })

  it('disabled and readonly reach the input; focus, blur and select are exposed', async () => {
    const w = mountInput({ modelValue: 'abc', disabled: true })
    expect(field(w).attributes('disabled')).toBeDefined()
    expect(w.get('[data-part="field"]').classes()).toContain('cursor-not-allowed')
    const live = mountInput({ modelValue: 'abc', readonly: true })
    expect(field(live).attributes('readonly')).toBeDefined()
    ;(live.vm as unknown as { focus(): void }).focus()
    expect(document.activeElement).toBe(field(live).element)
    ;(live.vm as unknown as { select(): void }).select()
    expect(field(live).element.selectionEnd).toBe(3)
    ;(live.vm as unknown as { blur(): void }).blur()
    expect(document.activeElement).not.toBe(field(live).element)
  })

  it('has the control heights of its contract, and a base input is as tall as a base button', () => {
    expect(CONTROL_HEIGHT_PX).toEqual({ xs: 24, sm: 28, base: 32, md: 36, lg: 40 })
    for (const size of ['xs', 'sm', 'base', 'md', 'lg'] as const) {
      const w = mountInput({ size })
      expect(w.classes(), size).toContain(CONTROL_HEIGHT[size])
      expect(w.attributes('data-size')).toBe(size)
    }
    // The default, and an unknown size such as the 0.x "middle", are base: 32px.
    expect(mountInput().classes()).toContain('h-(--control-h)')
    expect(mountInput({ size: 'middle' }).classes()).toContain('h-(--control-h)')
    const button = mount(IButton, { props: { size: 'base' } })
    expect(button.classes()).toContain(CONTROL_HEIGHT.base)
  })

  it('is full width unless the page sets a width on it', () => {
    expect(mountInput().classes()).toContain('w-full')
    for (const width of ['w-40', 'md:w-64', 'flex-1', 'size-20', 'basis-1/2']) {
      const classes = mountInput({}, { attrs: { class: width } }).classes()
      expect(classes, width).toContain(width)
      expect(classes, width).not.toContain('w-full')
    }
    // A class that is not about width leaves the default.
    expect(mountInput({}, { attrs: { class: 'mt-2' } }).classes()).toContain('w-full')
    // A min or max width bounds the full width, as it bounds a 100% wide input: `max-w-xs` is full width
    // up to 20rem, not as wide as the text.
    for (const bound of ['max-w-xs', 'sm:max-w-lg', 'min-w-[200px]']) expect(mountInput({}, { attrs: { class: bound } }).classes(), bound).toEqual(expect.arrayContaining(['w-full', bound]))
  })

  it('input matches its contract', () => {
    expectContract(IInput, 'input')
  })

  it('a render in the middle of a composition keeps the text being composed', async () => {
    const w = mountInput({ modelValue: 'ab' })
    await field(w).trigger('compositionstart')
    await field(w).setValue('abxi')
    await w.setProps({ placeholder: 'Name' })
    expect(field(w).element.value).toBe('abxi')
    expect(w.emitted('update:modelValue')).toBeUndefined()
    await field(w).trigger('compositionend')
    expect(w.emitted('update:modelValue')).toEqual([['abxi']])
  })

  it('the password button is a tab stop with a fixed name, and keeps the focus when the keyboard presses it', async () => {
    const w = mountInput({ modelValue: 'secret', type: 'password' })
    const toggle = w.get<HTMLButtonElement>('[data-part="visibility"]')
    expect(toggle.element.tabIndex).toBe(0)
    toggle.element.focus()
    await toggle.trigger('click')
    expect(field(w).attributes('type')).toBe('text')
    expect(document.activeElement).toBe(toggle.element)
    expect(toggle.attributes()).toMatchObject({ 'aria-label': 'Show password', 'aria-pressed': 'true' })
  })
})
