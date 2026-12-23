import Alpine from 'alpinejs'
import { afterEach, describe, expect, it } from 'vitest'
import { ispaAutoComplete } from '../src/auto-complete.ts'
import { flush, mount } from './alpine.ts'

Alpine.data('ispaAutoComplete', ispaAutoComplete)

afterEach(() => {
  document.body.innerHTML = ''
})

const markup = (value = '') => `
  <span x-data="ispaAutoComplete({ value: '${value}', disabled: false, filter: true })" x-modelable="text">
    <span data-part="field">
      <input data-part="input" name="name" role="combobox" aria-expanded="false" aria-controls="ac" value="${value}" />
      <button type="button" data-part="clear" ${value ? '' : 'hidden'}></button>
    </span>
    <div id="ac" role="listbox" data-class-active="is-active" hidden>
      <div id="ac-0" role="option" aria-selected="false" data-value="Nguyễn Văn An">Nguyễn Văn An</div>
      <div id="ac-1" role="option" aria-selected="false" data-value="Nguyễn Thị Bình">Nguyễn Thị Bình</div>
      <div id="ac-2" role="option" aria-selected="false" data-value="Trần Cường">Trần Cường</div>
    </div>
  </span>`

const press = (el: Element, key: string) => el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
const type = async (input: HTMLInputElement, text: string) => {
  input.value = text
  input.dispatchEvent(new Event('input', { bubbles: true }))
  await flush()
}

describe('ispaAutoComplete', () => {
  it('auto-complete filters options and Enter fills the input', async () => {
    const host = await mount(markup())
    const root = host.firstElementChild as HTMLElement
    const input = root.querySelector<HTMLInputElement>('input')!
    const panel = root.querySelector<HTMLElement>('[role="listbox"]')!
    const changes: unknown[] = []
    root.addEventListener('change', (e) => changes.push((e as CustomEvent).detail))

    await type(input, 'nguyễn')
    expect(panel.hidden).toBe(false)
    expect(input.getAttribute('aria-expanded')).toBe('true')
    const shown = Array.from(panel.querySelectorAll<HTMLElement>('[role="option"]')).filter((o) => !o.hidden)
    expect(shown.map((o) => o.dataset.value)).toEqual(['Nguyễn Văn An', 'Nguyễn Thị Bình'])

    press(input, 'ArrowDown')
    press(input, 'ArrowDown')
    expect(input.getAttribute('aria-activedescendant')).toBe('ac-1')
    press(input, 'Enter')
    await flush()
    expect(input.value).toBe('Nguyễn Thị Bình')
    expect(changes.at(-1)).toBe('Nguyễn Thị Bình')
    expect(panel.hidden).toBe(true)
    expect(input.getAttribute('aria-expanded')).toBe('false')
    expect(root.querySelector<HTMLElement>('[data-part="clear"]')!.hidden).toBe(false)
  })

  it('keeps free text, closes when nothing matches, and leaves Enter to the form', async () => {
    const host = await mount(markup())
    const root = host.firstElementChild as HTMLElement
    const input = root.querySelector<HTMLInputElement>('input')!
    const panel = root.querySelector<HTMLElement>('[role="listbox"]')!
    await type(input, 'Một cái tên khác')
    expect(panel.hidden).toBe(true)
    expect(input.value).toBe('Một cái tên khác')
    // With the list open but no suggestion active, Enter is not taken.
    await type(input, 'trần')
    const enter = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })
    input.dispatchEvent(enter)
    expect(enter.defaultPrevented).toBe(false)
    expect(input.value).toBe('trần')
    // Escape closes and keeps the text.
    press(input, 'Escape')
    expect(panel.hidden).toBe(true)
    expect(input.value).toBe('trần')
  })

  it('clear empties the field', async () => {
    const host = await mount(markup('Trần Cường'))
    const root = host.firstElementChild as HTMLElement
    root.querySelector<HTMLElement>('[data-part="clear"]')!.click()
    await flush()
    expect(root.querySelector<HTMLInputElement>('input')!.value).toBe('')
    expect(root.querySelector<HTMLElement>('[data-part="clear"]')!.hidden).toBe(true)
  })

  it('uses up only the Enter that chooses', async () => {
    const host = await mount(markup())
    const input = host.querySelector<HTMLInputElement>('input')!
    // dispatchEvent gives false when the key was cancelled.
    expect(press(input, 'Enter')).toBe(true)
    await type(input, 'nguyễn')
    expect(press(input, 'Enter')).toBe(true)
    press(input, 'ArrowDown')
    expect(press(input, 'Enter')).toBe(false)
  })
})
