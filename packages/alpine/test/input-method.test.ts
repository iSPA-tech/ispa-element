import Alpine from 'alpinejs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ispaAutoComplete } from '../src/auto-complete.ts'
import { ispaCommandPalette } from '../src/command-palette.ts'
import { confirmDialog } from '../src/confirm.ts'
import { ispaCascader } from '../src/cascader.ts'
import { ispaColorInput } from '../src/color-input.ts'
import { ispaEditableText } from '../src/editable-text.ts'
import { ispaInputNumber } from '../src/input-number.ts'
import { onEscape, openLayer } from '../src/layers.ts'
import { ispaSelect } from '../src/select.ts'
import { flush, mount } from './alpine.ts'
import './dialog-polyfill.ts'

// Synthetic events. That a browser sends them so is in packages/gate/src/input-method.spec.ts.

Alpine.data('ispaAutoComplete', ispaAutoComplete)
Alpine.data('ispaCascader', ispaCascader)
Alpine.data('ispaColorInput', ispaColorInput)
Alpine.data('ispaCommandPalette', ispaCommandPalette)
Alpine.data('ispaEditableText', ispaEditableText)
Alpine.data('ispaInputNumber', ispaInputNumber)
Alpine.data('ispaSelect', ispaSelect)
Element.prototype.scrollIntoView = () => {}
afterEach(() => void (document.body.innerHTML = ''))

const IME = [['composing', { isComposing: true, keyCode: 229 }], ['Safari, after compositionend', { isComposing: false, keyCode: 229 }]] as const
const press = (el: Element, key: string, init: KeyboardEventInit = {}) => el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }))
const put = async (el: HTMLInputElement, text: string, isComposing = false) => {
  el.value = text
  el.dispatchEvent(new InputEvent('input', { bubbles: true, isComposing }))
  await flush()
}
const compose = async (el: HTMLInputElement, ...texts: string[]) => {
  el.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }))
  for (const text of texts) await put(el, text, true)
}
const end = async (el: Element) => {
  el.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }))
  await flush()
}
const heard = (el: Element, type: string) => {
  const details: unknown[] = []
  el.addEventListener(type, (event) => details.push((event as CustomEvent).detail))
  return details
}
const NAMES = ['Nguyễn Minh Vương', 'Đặng Thị Ngọc Hân']
const option = (name: string, i: number) => `<div id="o-${i}" role="option" aria-selected="false" data-value="${name}" data-label="${name}"><span data-part="option-content">${name}</span></div>`
const select = (options: object, names = NAMES) => `
  <span x-data='ispaSelect(${JSON.stringify({ searchable: true, ...options })})' x-modelable="model">
    <span data-part="selector"><span data-part="tag-list"></span><input data-part="input" role="combobox" aria-expanded="false"></span>
    <template data-part="tag-template"><span data-part="tag"><span data-part="tag-label"></span></span></template>
    <div role="listbox" id="list" hidden><template data-part="option-template">${option('', 9)}</template><div data-part="rows">${names.map(option).join('')}</div></div>
  </span>`
const auto = (names = NAMES) => `
  <span x-data="ispaAutoComplete({ value: '', disabled: false, filter: true })"><input data-part="input" role="combobox" aria-expanded="false"><div id="ac" role="listbox" hidden>${names.map(option).join('')}</div></span>`
const start = async (markup: string) => {
  const root = (await mount(markup)).firstElementChild as HTMLElement
  return { root, input: root.querySelector('input')! }
}
const shown = (root: Element) => [...root.querySelectorAll<HTMLElement>('[role="option"]')].filter((el) => !el.hidden).map((el) => el.dataset.value)

describe.each(IME)('a key of an input method (%s)', (_name, init) => {
  it('chooses no option, adds no tag and leaves the list open', async () => {
    for (const options of [{}, { tags: true, value: [] }]) {
      const { root, input } = await start(select(options))
      const changes = heard(root, 'change')
      await put(input, 'Nguy')
      press(input, 'Enter', init)
      press(input, 'Escape', init)
      expect(changes).toEqual([])
      expect(input.getAttribute('aria-expanded')).toBe('true')
    }
  })

  it('takes no suggestion', async () => {
    const { input } = await start(auto())
    await put(input, 'Nguy')
    press(input, 'ArrowDown')
    press(input, 'Enter', init)
    press(input, 'Escape', init)
    expect(input.value).toBe('Nguy')
    expect(input.getAttribute('aria-expanded')).toBe('true')
  })

  it('chooses no command', async () => {
    const { root, input } = await start(`
      <div x-data="ispaCommandPalette({ hotkey: '' })"><dialog data-part="dialog"><input data-part="input" x-on:input="filter($event.target.value)" x-on:keydown="onKey($event)">
        <div data-part="listbox"><div data-part="group"><div data-part="option" data-id="a" data-label="Quản lý độc giả"></div></div></div></dialog></div>`)
    const chosen = heard(root, 'ispa-select')
    await put(input, 'doc gia')
    press(input, 'Enter', init)
    expect(chosen).toEqual([])
    press(input, 'Enter')
    expect(chosen).toHaveLength(1)
  })

  it('does not answer a confirm dialog', async () => {
    const answer = vi.fn()
    void confirmDialog({ content: 'Delete', confirmText: 'Đặng' }).then(answer)
    const input = document.querySelector<HTMLInputElement>('dialog input')!
    await put(input, 'Đặng')
    press(input, 'Enter', init)
    press(input, 'Escape', init)
    await flush()
    expect(answer).not.toHaveBeenCalled()
    press(input, 'Escape')
    await flush()
    expect(answer).toHaveBeenCalledWith(false)
  })

  it('closes no layer', () => {
    const el = document.createElement('div')
    const close = vi.fn()
    const leave = openLayer(el)
    const stop = onEscape(el, close)
    press(document.body, 'Escape', init)
    expect(close).not.toHaveBeenCalled()
    stop()
    leave()
  })

  it('neither saves nor drops an edited text', () => {
    const text = ispaEditableText({ value: 'a' }) as unknown as { state: string; enter(event: KeyboardEvent): void; escape(event: KeyboardEvent): void }
    text.state = 'editing'
    text.enter(new KeyboardEvent('keydown', { key: 'Enter', ...init }))
    text.escape(new KeyboardEvent('keydown', { key: 'Escape', ...init }))
    expect(text.state).toBe('editing')
  })
})

describe('text in composition', () => {
  it.each([['select', () => select({})], ['auto-complete', () => auto()]])('%s asks for the finished text only, once', async (_name, markup) => {
    const { root, input } = await start(markup())
    const asked = heard(root, 'search')
    await put(input, 'x')
    await compose(input, 'xD', 'xĐ', 'xĐă')
    expect(asked).toEqual(['x'])
    await end(input)
    await put(input, 'xĐă')
    expect(asked).toEqual(['x', 'xĐă'])
    await put(input, 'xĐăn')
    expect(asked.at(-1)).toBe('xĐăn')
    expect(input.value).toBe('xĐăn')
  })

  it('a separator ends a tag when the composition is over', async () => {
    const { root, input } = await start(select({ tags: true, value: [], separators: [','] }))
    const changes = heard(root, 'change')
    await compose(input, 'Đặng,')
    expect(input.value).toBe('Đặng,')
    expect(changes).toEqual([])
    await end(input)
    expect(changes).toEqual([['Đặng']])
    expect(input.value).toBe('')
  })
})

describe.each([['NFC', 'NFD'], ['NFD', 'NFC']] as const)('options in %s and a text in %s', (listed, typed) => {
  const list = NAMES.map((name) => name.normalize(listed))
  it('are found, and a tag that names one is that option', async () => {
    for (const markup of [select({}, list), auto(list)]) {
      const { root, input } = await start(markup)
      await put(input, 'đặng'.normalize(typed))
      expect(shown(root)).toEqual([list[1]])
    }
    const { root, input } = await start(select({ tags: true, value: [] }, list))
    const changes = heard(root, 'change')
    await put(input, NAMES[1]!.normalize(typed))
    press(input, 'Enter')
    expect(changes).toEqual([[list[1]]])
  })
})

describe('a pause in a composition', () => {
  // `mount` and `flush` of the tests wait with real timers: only the pause itself is measured with others.
  const wait = async (ms: number) => (vi.advanceTimersByTime(ms), vi.useRealTimers(), await flush())
  const composing = (input: HTMLInputElement, text: string) => {
    vi.useFakeTimers()
    input.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }))
    input.value = text
    input.dispatchEvent(new InputEvent('input', { bubbles: true, isComposing: true }))
  }
  afterEach(() => void vi.useRealTimers())

  it.each([['select', () => select({})], ['auto-complete', () => auto()]])('%s: tells the text once, and the end does not tell it again', async (_name, markup) => {
    const { root, input } = await start(markup())
    const asked = heard(root, 'search')
    composing(input, 'her')
    vi.advanceTimersByTime(399)
    expect(asked).toEqual([])
    await wait(1)
    expect(asked).toEqual(['her'])
    await end(input)
    expect(asked).toEqual(['her'])
    composing(input, 'heron')
    input.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }))
    await wait(1000)
    expect(asked).toEqual(['her', 'heron'])
  })

  it.each([['select', () => select({})]])('%s: tells nothing after the field was left', async (_name, markup) => {
    const { root, input } = await start(markup())
    const asked = heard(root, 'search')
    composing(input, 'her')
    input.dispatchEvent(new FocusEvent('blur'))
    await wait(1000)
    expect(asked).toEqual([])
  })

  it('an auto-complete that is left without an end searches at once, and not later', async () => {
    const { root, input } = await start(auto())
    const asked = heard(root, 'search')
    const changes = heard(root, 'change')
    composing(input, 'Vu')
    input.dispatchEvent(new FocusEvent('blur'))
    expect(asked).toEqual(['Vu'])
    await wait(1000)
    await end(input)
    expect([asked, changes]).toEqual([['Vu'], ['Vu']])
    expect(input.getAttribute('aria-expanded')).toBe('false')
  })

  it('a select splits a tag at the end only, and an auto-complete keeps a choice', async () => {
    const { root, input } = await start(select({ tags: true, value: [], separators: [','] }))
    const changes = heard(root, 'change')
    composing(input, 'Đặng,')
    await wait(400)
    expect(changes).toEqual([])
    await end(input)
    expect(changes).toEqual([['Đặng']])
    const other = await start(auto())
    const asked = heard(other.root, 'search')
    composing(other.input, 'nguy')
    other.root.querySelector<HTMLElement>('[role="option"]')!.click()
    await wait(1000)
    await end(other.input)
    expect(asked).toEqual([])
    expect(other.input.value).toBe(NAMES[0])
  })
})
