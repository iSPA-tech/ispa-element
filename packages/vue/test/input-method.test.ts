import { mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { h, nextTick } from 'vue'
import { confirm, IAutoComplete, ICascader, IColorInput, ICommandPalette, IConfirm, IDatePicker, IEditableText, IInput, IInputNumber, IPagination, IPopover, IRangePicker, ISelect, ITextarea, ITimePicker, ITimeRangePicker } from '../src/index.ts'

// Synthetic events: what a component does with the events of an input method. That a browser sends them so is in packages/gate/src/input-method.spec.ts.

beforeAll(() => {
  Element.prototype.scrollIntoView = () => {}
  const proto = HTMLDialogElement.prototype as HTMLDialogElement & { showModal?: () => void; close?: () => void }
  proto.showModal ??= function (this: HTMLDialogElement) { this.setAttribute('open', '') }
  proto.close ??= function (this: HTMLDialogElement) { this.removeAttribute('open') }
})
const mounted: VueWrapper[] = []
const show = (component: unknown, options: Record<string, unknown> = {}) => {
  const w = mount(component as never, { attachTo: document.body, ...options }) as unknown as VueWrapper
  mounted.push(w)
  return w
}
afterEach(() => {
  mounted.splice(0).forEach((w) => w.unmount())
  document.body.innerHTML = ''
})

/** The two ways a key arrives that belongs to an input method. Safari ends the composition first, and only the key code tells. */
const IME = [['composing', { isComposing: true, keyCode: 229 }], ['Safari, after compositionend', { isComposing: false, keyCode: 229 }]] as const
const press = async (el: Element, key: string, init: KeyboardEventInit = {}) => {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init })
  el.dispatchEvent(event)
  await nextTick()
  return event
}
const put = async (el: HTMLInputElement | HTMLTextAreaElement, text: string, isComposing = false) => {
  el.value = text
  el.dispatchEvent(new InputEvent('input', { bubbles: true, isComposing }))
  await nextTick()
}
const compose = async (el: HTMLInputElement | HTMLTextAreaElement, ...texts: string[]) => {
  el.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }))
  for (const text of texts) await put(el, text, true)
}
const end = async (el: Element) => {
  el.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }))
  await nextTick()
}
const inputOf = (w: VueWrapper) => w.element.querySelector('input') ?? (w.element as HTMLInputElement)
const NAMES = ['Nguyễn Minh Vương', 'Đặng Thị Ngọc Hân']
const options = NAMES.map((value) => ({ value, label: value }))

describe.each(IME)('a key of an input method (%s)', (_name, init) => {
  it('does not search or confirm in a text field', async () => {
    const w = show(IInput, { props: { type: 'search', modelValue: 'Đặng' } })
    await press(inputOf(w), 'Enter', init)
    expect(w.emitted('pressEnter')).toBeUndefined()
    expect(w.emitted('search')).toBeUndefined()
    const area = show(ITextarea, { props: { modelValue: 'Đặng' } })
    await press(area.element.querySelector('textarea')!, 'Enter', init)
    expect(area.emitted('pressEnter')).toBeUndefined()
  })

  it('chooses no option and leaves the list open', async () => {
    const w = show(ISelect, { props: { options, showSearch: true } })
    const input = inputOf(w)
    await put(input, 'Nguy')
    await press(input, 'Enter', init)
    await press(input, 'Escape', init)
    expect(w.emitted('change')).toBeUndefined()
    expect(input.getAttribute('aria-expanded')).toBe('true')
  })

  it('adds no tag', async () => {
    const w = show(ISelect, { props: { options: [], mode: 'tags', modelValue: [] } })
    await put(inputOf(w), 'Đặng')
    await press(inputOf(w), 'Enter', init)
    expect(w.emitted('change')).toBeUndefined()
  })

  it('takes no suggestion', async () => {
    const w = show(IAutoComplete, { props: { options: NAMES, modelValue: '' } })
    const input = inputOf(w)
    input.focus()
    await put(input, 'Ng')
    await press(input, 'ArrowDown')
    await press(input, 'Enter', init)
    expect(w.emitted('select')).toBeUndefined()
    await press(input, 'Escape', init)
    expect(input.getAttribute('aria-expanded')).toBe('true')
  })

  it('chooses nothing in a cascader', async () => {
    const w = show(ICascader, { props: { options, showSearch: true } })
    await put(inputOf(w), 'Nguy')
    await press(inputOf(w), 'Enter', init)
    expect(w.emitted('change')).toBeUndefined()
    await press(inputOf(w), 'Escape', init)
    expect(inputOf(w).getAttribute('aria-expanded')).toBe('true')
  })

  it.each([
    ['date', IDatePicker, {}], ['time', ITimePicker, {}], ['range', IRangePicker, {}], ['time range', ITimeRangePicker, {}],
  ])('leaves the text and the panel of a %s picker', async (_kind, component, props) => {
    const w = show(component, { props })
    const input = inputOf(w)
    input.focus()
    input.click()
    await nextTick()
    expect(input.getAttribute('aria-expanded')).toBe('true')
    await put(input, '1')
    await press(input, 'Escape', init)
    await press(input, 'Enter', init)
    expect(input.getAttribute('aria-expanded')).toBe('true')
    expect(input.value).toBe('1')
    expect(input.getAttribute('aria-invalid')).toBeNull()
  })

  it('does not settle a number, a colour or a page number', async () => {
    const number = show(IInputNumber, { props: { modelValue: 1, max: 5 } })
    await put(inputOf(number), '9')
    await press(inputOf(number), 'Enter', init)
    expect(number.emitted('pressEnter')).toBeUndefined()
    const colour = show(IColorInput, { props: { modelValue: '#112233' } })
    const hex = colour.element.querySelector('[data-part="field"] input') as HTMLInputElement
    await put(hex, '#zz')
    await press(hex, 'Enter', init)
    expect(hex.getAttribute('aria-invalid')).toBeNull()
    const pages = show(IPagination, { props: { simple: true, total: 100 } })
    await put(inputOf(pages), '3')
    await press(inputOf(pages), 'Enter', init)
    expect(pages.emitted('change')).toBeUndefined()
  })

  it('neither saves nor drops an edited text', async () => {
    const w = show(IEditableText, { props: { modelValue: 'Thư viện', label: 'Title' } })
    await w.get('button').trigger('click')
    const input = inputOf(w)
    await put(input, 'Thư viện Công giáo')
    await press(input, 'Enter', init)
    await press(input, 'Escape', init)
    expect(w.element.getAttribute('data-state')).toBe('editing')
  })

  it('does not answer a confirm dialog', async () => {
    const onOk = vi.fn()
    show(IConfirm)
    const handle = confirm({ title: 'Delete', confirmText: 'Đặng', onOk })
    await nextTick()
    await nextTick()
    const input = document.querySelector<HTMLInputElement>('[data-part="field"]')!
    await put(input, 'Đặng')
    await press(input, 'Enter', init)
    expect(onOk).not.toHaveBeenCalled()
    handle.destroy()
  })

  it('does not close a popover with a field in it', async () => {
    const w = show(IPopover, { props: { trigger: 'click' }, slots: { default: () => h('button', 'Open'), content: () => h('input', { id: 'inside' }) } })
    await w.get('button').trigger('click')
    await nextTick()
    const inside = document.getElementById('inside')!
    await press(inside, 'Escape', init)
    expect(document.getElementById('inside')).not.toBeNull()
    expect(w.emitted('update:open') ?? w.emitted('update:visible') ?? []).not.toContainEqual([false])
  })

  it('chooses no command', async () => {
    const w = show(ICommandPalette, { props: { modelValue: true, items: [{ id: 'a', label: 'Quản lý độc giả' }] } })
    await nextTick()
    await press(document.querySelector('dialog input')!, 'Enter', init)
    expect(w.emitted('select')).toBeUndefined()
  })
})

describe('text in composition', () => {
  it.each([['select', ISelect, { options, showSearch: true, filterOption: false }], ['auto-complete', IAutoComplete, { options: NAMES, filterOption: false }], ['cascader', ICascader, { options, showSearch: true }]])(
    '%s asks for the finished text only, once', async (_name, component, props) => {
      const w = show(component, { props })
      const input = inputOf(w)
      await put(input, 'x')
      await compose(input, 'xD', 'xĐ', 'xĐă')
      expect(w.emitted('search')).toEqual([['x']])
      expect(input.value).toBe('xĐă')
      await end(input)
      // Firefox sends one more `input` with the same text.
      await put(input, 'xĐă')
      expect(w.emitted('search')).toEqual([['x'], ['xĐă']])
      // Not stuck: plain typing is heard at once.
      await put(input, 'xĐăn')
      expect(w.emitted('search')?.at(-1)).toEqual(['xĐăn'])
    })

  it('a select offers nothing of the text before, and the old text again after the composition was dropped', async () => {
    const w = show(ISelect, { props: { options, showSearch: true, filterOption: false, optionsFor: 'a' } })
    const input = inputOf(w)
    await put(input, 'a')
    const row = () => document.querySelector('[role="option"]')!
    expect(row().getAttribute('aria-disabled')).toBeNull()
    await compose(input, 'ab')
    expect(row().getAttribute('aria-disabled')).toBe('true')
    await put(input, 'a', true)
    await end(input)
    expect(row().getAttribute('aria-disabled')).toBeNull()
    expect(w.emitted('search')).toEqual([['a']])
    await press(input, 'Enter')
    expect(w.emitted('change')?.[0]?.[0]).toBe(NAMES[0])
  })

  it.each([true, undefined])('an answer to the text before that comes during the composition is not taken with Enter after it (loading: %s)', async (loading) => {
    const w = show(ISelect, { props: { options: [], showSearch: true, filterOption: false, onSearch: () => void w.setProps({ loading }) } })
    const input = inputOf(w)
    await put(input, 'Ng')
    await compose(input, 'Nguyễn')
    await w.setProps({ options, loading: false })
    await end(input)
    expect(w.emitted('search')).toEqual([['Ng'], ['Nguyễn']])
    await press(input, 'Enter')
    expect(w.emitted('change')).toBeUndefined()
    expect(input.value).toBe('Nguyễn')
  })

  it('a separator ends a tag when the composition is over', async () => {
    const w = show(ISelect, { props: { options: [], mode: 'tags', modelValue: [], tokenSeparators: [','] } })
    const input = inputOf(w)
    await compose(input, 'Đặng,')
    expect(input.value).toBe('Đặng,')
    expect(w.emitted('change')).toBeUndefined()
    await end(input)
    expect(w.emitted('change')?.[0]?.[0]).toEqual(['Đặng'])
    expect(input.value).toBe('')
  })

  it('is not lost when the focus leaves without an end', async () => {
    const w = show(IInput, { props: { modelValue: '' } })
    const input = inputOf(w)
    await compose(input, 'Đặng')
    expect(w.emitted('update:modelValue')).toBeUndefined()
    input.dispatchEvent(new FocusEvent('blur'))
    expect(w.emitted('update:modelValue')).toEqual([['Đặng']])
    // And the field is not stuck.
    await put(input, 'Đặng T')
    expect(w.emitted('update:modelValue')?.at(-1)).toEqual(['Đặng T'])
    const area = show(ITextarea, { props: { modelValue: '' } })
    const el = area.element.querySelector('textarea')!
    await compose(el, 'Hân')
    el.dispatchEvent(new FocusEvent('blur'))
    expect(area.emitted('update:modelValue')).toEqual([['Hân']])
    const auto = show(IAutoComplete, { props: { options: [], modelValue: '' } })
    await compose(inputOf(auto), 'Hân')
    inputOf(auto).dispatchEvent(new FocusEvent('blur'))
    expect(auto.emitted('update:modelValue')).toEqual([['Hân']])
  })
})

describe('composed and decomposed text', () => {
  const forms = [['NFC', 'NFD'], ['NFD', 'NFC']] as const
  it.each(forms)('finds an option in %s by a text in %s', async (listed, typed) => {
    const list = NAMES.map((name) => name.normalize(listed))
    const text = 'đặng'.normalize(typed)
    const w = show(ISelect, { props: { options: list, showSearch: true } })
    await put(inputOf(w), text)
    expect([...document.querySelectorAll('[role="option"]')].map((el) => el.textContent!.trim())).toEqual([list[1]])
    w.unmount()
    mounted.pop()
    const auto = show(IAutoComplete, { props: { options: list, modelValue: '' } })
    inputOf(auto).focus()
    await put(inputOf(auto), text)
    expect([...document.querySelectorAll('[role="option"]')].map((el) => el.textContent!.trim())).toEqual([list[1]])
    // The text itself stays as it was typed.
    expect(auto.emitted('update:modelValue')).toEqual([[text]])
  })

  it.each(forms)('a tag that names an option in %s, typed in %s, is that option', async (listed, typed) => {
    const list = NAMES.map((name) => name.normalize(listed))
    const w = show(ISelect, { props: { options: list, mode: 'tags', modelValue: [] } })
    await put(inputOf(w), NAMES[1]!.normalize(typed))
    await press(inputOf(w), 'Enter')
    expect(w.emitted('change')?.[0]?.[0]).toEqual([list[1]])
  })

  it('confirms a name that is typed in the other form', async () => {
    const onOk = vi.fn()
    show(IConfirm)
    const handle = confirm({ title: 'Delete', confirmText: 'Đặng'.normalize('NFD'), onOk })
    await nextTick()
    await nextTick()
    const input = document.querySelector<HTMLInputElement>('[data-part="field"]')!
    await put(input, 'Đặng'.normalize('NFC'))
    await press(input, 'Enter')
    expect(onOk).toHaveBeenCalledOnce()
    handle.destroy()
  })
})

describe('a pause in a composition', () => {
  beforeEach(() => void vi.useFakeTimers())
  afterEach(() => void vi.useRealTimers())
  const wait = async (ms: number) => (vi.advanceTimersByTime(ms), await nextTick())
  const KINDS = [['select', ISelect, { options, showSearch: true, filterOption: false }], ['auto-complete', IAutoComplete, { options: NAMES, filterOption: false }], ['cascader', ICascader, { options, showSearch: true }]] as const

  it.each(KINDS)('%s: tells the text once, and the end does not tell it again', async (name, component, props) => {
    const w = show(component as never, { props: props as never })
    const input = inputOf(w)
    await compose(input, 'h', 'he', 'her')
    await wait(399)
    expect(w.emitted('search')).toBeUndefined()
    await wait(1)
    expect(w.emitted('search')).toEqual([['her']])
    if (name === 'auto-complete') expect(w.emitted('update:modelValue')).toEqual([['h'], ['he'], ['her']])
    await end(input)
    await wait(1000)
    expect(w.emitted('search')).toEqual([['her']])
    // More of the word, and back to the text that is known: nothing new.
    await compose(input, 'hero', 'her')
    await wait(1000)
    await end(input)
    expect(w.emitted('search')).toEqual([['her']])
    await compose(input, 'heron')
    await end(input)
    await wait(1000)
    expect(w.emitted('search')).toEqual([['her'], ['heron']])
  })

  it.each(KINDS)('%s: tells nothing after the field was left, or is gone', async (_name, component, props) => {
    const w = show(component as never, { props: props as never })
    await compose(inputOf(w), 'her')
    w.unmount()
    await wait(1000)
    expect(w.emitted('search')).toBeUndefined()
    const left = show(component as never, { props: props as never })
    await compose(inputOf(left), 'her')
    inputOf(left).dispatchEvent(new FocusEvent('blur'))
    await nextTick()
    const before = left.emitted('search')?.length ?? 0
    await wait(1000)
    expect(left.emitted('search')?.length ?? 0).toBe(before)
  })

  it('a select: the answer can be chosen after the end, not by a key of the input method, and a tag is split at the end only', async () => {
    const w = show(ISelect, { props: { options: [], showSearch: true, filterOption: false } })
    const input = inputOf(w)
    await compose(input, 'Nguy')
    await wait(400)
    await w.setProps({ options })
    await press(input, 'Enter', IME[0][1])
    expect(w.emitted('change')).toBeUndefined()
    await end(input)
    await press(input, 'Enter')
    expect(w.emitted('change')?.[0]?.[0]).toBe(NAMES[0])
    const tags = show(ISelect, { props: { options: [], mode: 'tags', modelValue: [], tokenSeparators: [','] } })
    await compose(inputOf(tags), 'Đặng,')
    await wait(400)
    expect(tags.emitted('change')).toBeUndefined()
    await end(inputOf(tags))
    expect(tags.emitted('change')?.[0]?.[0]).toEqual(['Đặng'])
  })

  it('an auto-complete gives its value at each step, as the text that is shown', async () => {
    const w = show(IAutoComplete, { props: { options: NAMES, modelValue: '', filterOption: false } })
    await compose(inputOf(w), 'V', 'Vu')
    expect([w.emitted('update:modelValue'), w.emitted('change'), w.emitted('search')]).toEqual([[['V'], ['Vu']], [['V'], ['Vu']], undefined])
    await end(inputOf(w))
    expect([w.emitted('update:modelValue'), w.emitted('search')]).toEqual([[['V'], ['Vu']], [['Vu']]])
  })

  it.each([['before the pause', 0], ['after a pause', 400]])('a select: a composition that was dropped %s offers nothing until the answer comes', async (_name, pause) => {
    const w = show(ISelect, { props: { options: [{ value: 'old', label: 'Old' }], showSearch: true, filterOption: false } })
    const input = inputOf(w)
    await put(input, 'her')
    await compose(input, 'heron')
    if (pause) await wait(pause)
    await put(input, 'herons', true)
    await put(input, pause ? 'heron' : 'her', true)
    await end(input)
    await press(input, 'Enter')
    expect(w.emitted('change')).toBeUndefined()
    await w.setProps({ options })
    await press(input, 'Enter')
    expect(w.emitted('change')?.[0]?.[0]).toBe(NAMES[0])
  })

  it('a select: a composition that was dropped offers the answer that is there', async () => {
    const w = show(ISelect, { props: { options: [], showSearch: true, filterOption: false } })
    const input = inputOf(w)
    await put(input, 'her')
    await w.setProps({ options })
    await compose(input, 'heron', 'her')
    await end(input)
    await press(input, 'Enter')
    expect(w.emitted('change')?.[0]?.[0]).toBe(NAMES[0])
  })

  it('an auto-complete keeps a choice, and a new value of the page', async () => {
    const w = show(IAutoComplete, { props: { options: NAMES, modelValue: '', filterOption: false } })
    await compose(inputOf(w), 'her')
    document.querySelector<HTMLElement>('[role="option"]')!.click()
    await wait(1000)
    await end(inputOf(w))
    expect(w.emitted('update:modelValue')?.at(-1)).toEqual([NAMES[0]])
    const other = show(IAutoComplete, { props: { options: NAMES, modelValue: '', filterOption: false } })
    await compose(inputOf(other), 'her')
    await other.setProps({ modelValue: 'page' })
    await wait(1000)
    expect(other.emitted('update:modelValue')).toEqual([['her']])
    expect(other.emitted('search')).toBeUndefined()
  })
})
