import { afterEach, describe, expect, it, vi } from 'vitest'
import '../src/index.ts'
import type { IspaSelect } from '../src/select.ts'

vi.mock('@ispa-tech/element-core', async (original) => ({ ...(await original<typeof import('@ispa-tech/element-core')>()), anchorTo: () => () => {} }))
Element.prototype.scrollIntoView = () => {}

const OPTIONS = '<option value="">Choose</option><option value="hn">Hà Nội</option><option value="hue">Huế</option><option value="off" disabled>Đà Nẵng</option><option value="ct">Cần Thơ</option>'
const make = (tag = '', native = '', options = OPTIONS) => {
  document.body.innerHTML = `<form><label for="city">City</label><ispa-select class="ispa-select" ${tag}><span class="ispa-select__field"><select id="city" name="city" ${native}>${options}</select><span class="ispa-select__suffix"></span></span></ispa-select></form>`
  const el = document.querySelector<IspaSelect>('ispa-select')!
  const heard = vi.fn()
  el.addEventListener('change', heard)
  return { el, heard, native: el.querySelector('select')!, input: el.querySelector('input')!, list: () => el.querySelector<HTMLElement>('[role="listbox"]')!, form: document.querySelector('form')! }
}
const key = (el: Element, name: string) => {
  const event = new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true })
  el.dispatchEvent(event)
  return event
}
const type = (input: HTMLInputElement, text: string) => {
  input.value = text
  input.dispatchEvent(new Event('input', { bubbles: true }))
}
const rows = (list: HTMLElement) => [...list.querySelectorAll('[role="option"]')].map((row) => row.textContent)
const active = (input: HTMLInputElement) => document.getElementById(input.getAttribute('aria-activedescendant') ?? '')?.textContent
afterEach(() => void (document.body.innerHTML = ''))

describe('<ispa-select>', () => {
  it('stands in for the native select: one field for a screen reader, with its label and its value', () => {
    const { native, input } = make('', 'required')
    expect(native.getAttribute('aria-hidden')).toBe('true')
    expect(native.tabIndex).toBe(-1)
    expect(document.getElementById(input.getAttribute('aria-labelledby')!)?.textContent).toBe('City')
    expect(input.getAttribute('aria-required')).toBe('true')
    expect(document.querySelector('.ispa-select__value')?.textContent).toBe('Choose')
  })

  it('writes the choice into the native select and sends its events', () => {
    const { native, input, heard, list, form } = make()
    input.focus()
    key(input, 'ArrowDown')
    expect(input.getAttribute('aria-expanded')).toBe('true')
    // The option without a value is the text of the empty field, not a choice.
    expect(rows(list())).toEqual(['Hà Nội', 'Huế', 'Đà Nẵng', 'Cần Thơ'])
    expect(active(input)).toBe('Hà Nội')
    key(input, 'ArrowDown')
    key(input, 'ArrowDown')
    // The disabled one is skipped.
    expect(active(input)).toBe('Cần Thơ')
    key(input, 'Enter')
    expect(native.value).toBe('ct')
    expect(heard).toHaveBeenCalledOnce()
    expect(new FormData(form).get('city')).toBe('ct')
    expect(input.getAttribute('aria-expanded')).toBe('false')
    expect(document.getElementById(input.getAttribute('aria-describedby')!)?.textContent).toBe('Cần Thơ')
  })

  it('keeps Escape for itself while the list is open, and only then', () => {
    const { input } = make()
    key(input, 'Enter')
    const outside = vi.fn()
    document.addEventListener('keydown', outside)
    expect(key(input, 'Escape').defaultPrevented).toBe(true)
    expect(outside).not.toHaveBeenCalled()
    key(input, 'Escape')
    expect(outside).toHaveBeenCalledOnce()
    document.removeEventListener('keydown', outside)
  })

  it('searches without the accents, and says when nothing is found', () => {
    const { input, list } = make('searchable empty-text="Nothing"')
    type(input, 'ha n')
    expect(rows(list())).toEqual(['Hà Nội'])
    type(input, 'xyz')
    expect(list().textContent).toBe('Nothing')
    input.dispatchEvent(new Event('blur'))
    expect(input.value).toBe('')
  })

  it('shows several values as tags, and takes one away', () => {
    const { el, native, input, heard } = make('remove-label="Take away"', 'multiple', '<option value="a" selected>A</option><option value="b" selected>B</option>')
    const tags = () => [...el.querySelectorAll('.ispa-select__tag')].map((tag) => tag.textContent)
    expect(tags()).toEqual(['A', 'B'])
    el.querySelector<HTMLElement>('[aria-label="Take away A"]')!.click()
    expect(tags()).toEqual(['B'])
    key(input, 'Backspace')
    expect(native.selectedOptions).toHaveLength(0)
    expect(heard).toHaveBeenCalledTimes(2)
  })

  it('clears', () => {
    const { el, native, heard } = make('clearable clear-label="Empty it"', '', OPTIONS.replace('value="hue"', 'value="hue" selected'))
    expect(el.hasAttribute('data-clearable')).toBe(true)
    el.querySelector<HTMLElement>('[aria-label="Empty it"]')!.click()
    expect(native.value).toBe('')
    expect(heard).toHaveBeenCalledOnce()
    expect(el.hasAttribute('data-clearable')).toBe(false)
  })

  it('follows the page: a reset, a value set by a script, options that arrive later, and disabled', async () => {
    const { el, native, input, form } = make()
    const shown = () => el.querySelector('.ispa-select__value')?.textContent
    native.value = 'hue'
    expect(shown()).toBe('Choose')
    el.refresh()
    expect(shown()).toBe('Huế')
    form.reset()
    await new Promise((done) => setTimeout(done))
    expect(shown()).toBe('Choose')
    native.disabled = true
    native.innerHTML = '<option value="x">X</option>'
    await Promise.resolve()
    expect(shown()).toBe('X')
    expect(input.disabled).toBe(true)
  })

  it('writes the text of an option as text', () => {
    const { input, list } = make('', '', '<option value="x">&lt;img src=x onerror=alert(1)&gt;</option>')
    key(input, 'Enter')
    expect(list().querySelector('img')).toBeNull()
    expect(rows(list())).toEqual(['<img src=x onerror=alert(1)>'])
  })

  it('leaves the page as it was when it goes', () => {
    const { el } = make('', 'tabindex="3"')
    const before = `<span class="ispa-select__field"><select id="city" name="city" tabindex="3">${OPTIONS.replace(' disabled', ' disabled=""')}</select><span class="ispa-select__suffix"></span></span>`
    expect(el.innerHTML).not.toBe(before)
    el.remove()
    expect(el.innerHTML).toBe(before)
  })
})
