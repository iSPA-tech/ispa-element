import Alpine from 'alpinejs'
import { afterEach, describe, expect, it } from 'vitest'
import { ispaSelect } from '../src/select.ts'
import { flush, mount } from './alpine.ts'

Alpine.data('ispaSelect', ispaSelect)

afterEach(() => {
  document.body.innerHTML = ''
})

const config = (extra: Record<string, unknown> = {}) => JSON.stringify({ value: null, multiple: false, tags: false, searchable: true, name: 'status', separators: [], filterProp: 'value', ...extra }).replace(/"/g, '&quot;')

const row = (index: number, value: string, label: string, extra = '') =>
  `<div id="s-option-${index}" role="option" aria-selected="false" data-value="${value}" data-label="${label}" data-group="" ${extra}><span data-part="option-content">${label}</span><svg data-part="check" class="hidden"></svg></div>`

const markup = (extra: Record<string, unknown> = {}, attrs = '') => `
  <span x-data="ispaSelect(${config(extra)})" x-modelable="model" ${attrs}>
    <span data-part="selector">
      <span data-part="tag-list"></span>
      <template data-part="tag-template"><span data-part="tag"><span data-part="tag-label"></span><button type="button" data-part="tag-remove"></button></span></template>
      <span data-part="value" hidden><span></span></span>
      <span data-part="placeholder">Status</span>
      <input data-part="input" role="combobox" aria-expanded="false" aria-controls="s" />
    </span>
    <div id="s" role="listbox" data-class-active="is-active" data-class-chosen="is-chosen" hidden>
      <div data-part="empty" hidden>No data</div>
      <div data-part="rows">
        ${row(0, 'draft', 'Draft')}${row(1, 'review', 'Review')}${row(2, 'archived', 'Archived', 'aria-disabled="true"')}${row(3, 'published', 'Published')}
      </div>
      <template data-part="option-template"><div role="option" aria-selected="false" data-value="" data-label="" data-group="" data-created><span data-part="option-content"></span></div></template>
    </div>
  </span>`

const press = (el: Element, key: string) => el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
const hidden = (root: Element) => Array.from(root.querySelectorAll<HTMLInputElement>('input[type="hidden"]')).map((i) => `${i.name}=${i.value}`)
const type = async (input: HTMLInputElement, text: string) => {
  input.value = text
  input.dispatchEvent(new Event('input', { bubbles: true }))
  await flush()
}

describe('ispaSelect', () => {
  it('select combobox moves with arrows and writes hidden inputs', async () => {
    const host = await mount(markup())
    const root = host.firstElementChild as HTMLElement
    const input = root.querySelector<HTMLInputElement>('[data-part="input"]')!
    const panel = root.querySelector<HTMLElement>('[role="listbox"]')!
    const options = Array.from(root.querySelectorAll<HTMLElement>('[role="option"]'))
    const changes: unknown[] = []
    root.addEventListener('change', (e) => changes.push((e as CustomEvent).detail))

    // A closed field with no value posts an empty one.
    expect(hidden(root)).toEqual(['status='])
    press(input, 'ArrowDown')
    await flush()
    expect(panel.hidden).toBe(false)
    expect(input.getAttribute('aria-expanded')).toBe('true')
    expect(input.getAttribute('aria-activedescendant')).toBe('s-option-0')
    expect(options[0]!.classList.contains('is-active')).toBe(true)

    // The disabled option is skipped.
    press(input, 'ArrowDown')
    press(input, 'ArrowDown')
    expect(input.getAttribute('aria-activedescendant')).toBe('s-option-3')
    press(input, 'Enter')
    await flush()
    expect(hidden(root)).toEqual(['status=published'])
    expect(changes).toEqual(['published'])
    expect(panel.hidden).toBe(true)
    expect(input.getAttribute('aria-expanded')).toBe('false')
    expect(options[3]!.getAttribute('aria-selected')).toBe('true')
    expect(options[3]!.classList.contains('is-chosen')).toBe(true)
    // The chosen text shows, the placeholder gives way.
    expect(root.querySelector<HTMLElement>('[data-part="value"]')!.hidden).toBe(false)
    expect(root.querySelector('[data-part="value"]')!.textContent).toBe('Published')
    expect(root.querySelector<HTMLElement>('[data-part="placeholder"]')!.hidden).toBe(true)
    expect(root.hasAttribute('data-has-value')).toBe(true)

    // Escape closes and keeps the value; the list reopens on the chosen option.
    press(input, 'ArrowDown')
    await flush()
    expect(input.getAttribute('aria-activedescendant')).toBe('s-option-3')
    press(input, 'Escape')
    expect(panel.hidden).toBe(true)
    expect(hidden(root)).toEqual(['status=published'])
  })

  it('filters while typing and opens on the first match', async () => {
    const host = await mount(markup())
    const root = host.firstElementChild as HTMLElement
    const input = root.querySelector<HTMLInputElement>('[data-part="input"]')!
    await type(input, 'pub')
    const shown = Array.from(root.querySelectorAll<HTMLElement>('[role="option"]')).filter((o) => !o.hidden)
    expect(shown.map((o) => o.dataset.value)).toEqual(['published'])
    expect(input.getAttribute('aria-activedescendant')).toBe('s-option-3')
    await type(input, 'zzz')
    expect(root.querySelector<HTMLElement>('[data-part="empty"]')!.hidden).toBe(false)
    press(input, 'Escape')
    expect(input.value).toBe('')
  })

  it('writes one hidden input for each value in multiple mode and removes a tag', async () => {
    const host = await mount(markup({ multiple: true, name: 'tags[]', value: ['draft'] }))
    const root = host.firstElementChild as HTMLElement
    const input = root.querySelector<HTMLInputElement>('[data-part="input"]')!
    expect(hidden(root)).toEqual(['tags[]=draft'])
    expect(root.querySelectorAll('[data-part="tag-list"] [data-part="tag"]')).toHaveLength(1)
    press(input, 'ArrowDown')
    press(input, 'ArrowDown')
    press(input, 'Enter')
    await flush()
    expect(hidden(root)).toEqual(['tags[]=draft', 'tags[]=review'])
    // A multiple list stays open for the next choice.
    expect(root.querySelector<HTMLElement>('[role="listbox"]')!.hidden).toBe(false)
    expect(Array.from(root.querySelectorAll('[data-part="tag-label"]')).map((t) => t.textContent)).toEqual(['Draft', 'Review'])
    root.querySelector<HTMLElement>('[data-part="tag"][data-value="draft"] [data-part="tag-remove"]')!.click()
    await flush()
    expect(hidden(root)).toEqual(['tags[]=review'])
    // Backspace in an empty field removes the last tag.
    press(input, 'Backspace')
    expect(hidden(root)).toEqual([])
  })

  it('tags mode keeps typed text and splits on separators', async () => {
    const host = await mount(markup({ multiple: true, tags: true, name: 'k[]', separators: [','], value: ['news'] }))
    const root = host.firstElementChild as HTMLElement
    const input = root.querySelector<HTMLInputElement>('[data-part="input"]')!
    await type(input, 'free text')
    press(input, 'Enter')
    await flush()
    expect(hidden(root)).toEqual(['k[]=news', 'k[]=free text'])
    await type(input, 'a, b,')
    expect(hidden(root)).toEqual(['k[]=news', 'k[]=free text', 'k[]=a', 'k[]=b'])
    expect(input.value).toBe('')
  })

  it('tags mode takes the typed text on the way out, and not when another window comes to the front', async () => {
    const host = await mount(markup({ multiple: true, tags: true, name: 'k[]', value: [] }))
    const root = host.firstElementChild as HTMLElement
    const input = root.querySelector<HTMLInputElement>('[data-part="input"]')!
    input.focus()
    await type(input, 'new')
    input.dispatchEvent(new FocusEvent('blur'))
    expect([hidden(root), input.value]).toEqual([[], 'new'])
    input.blur()
    await flush()
    expect([hidden(root), input.value]).toEqual([['k[]=new'], ''])
  })

  it('a click on an option chooses it', async () => {
    const host = await mount(markup({ value: 'draft' }, 'data-has-value'))
    const root = host.firstElementChild as HTMLElement
    root.querySelector<HTMLElement>('[data-part="selector"]')!.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }))
    await flush()
    root.querySelector<HTMLElement>('[data-value="review"]')!.click()
    await flush()
    expect(hidden(root)).toEqual(['status=review'])
    expect(root.querySelector('[data-part="value"]')!.textContent).toBe('Review')
  })

  it('with a second line the search also reads the label and the description, and a tag brings the small avatar', async () => {
    const people = `
      <span x-data="ispaSelect(${config({ multiple: true, value: ['u1'], rich: true, filterProp: 'value' })})" x-modelable="model">
        <span data-part="selector">
          <span data-part="tag-list"></span>
          <template data-part="tag-template"><span data-part="tag"><span data-part="tag-label"></span></span></template>
          <input data-part="input" role="combobox" aria-expanded="false" aria-controls="p" />
        </span>
        <div id="p" role="listbox" data-class-active="is-active" data-class-chosen="is-chosen" hidden>
          <div data-part="empty" hidden>No data</div>
          <div data-part="rows">
            <div id="p-option-0" role="option" data-value="u1" data-label="Nguyen Van An" data-description="an.nguyen" data-group=""><span data-part="option-content">Nguyen Van An</span><template data-part="tag-avatar-template"><img data-part="tag-avatar" alt="" src="data:," /></template></div>
            <div id="p-option-1" role="option" data-value="u2" data-label="Tran Thi Binh" data-description="binh.tran" data-group=""><span data-part="option-content">Tran Thi Binh</span></div>
          </div>
        </div>
      </span>`
    const host = await mount(people)
    const root = host.firstElementChild as HTMLElement
    const input = root.querySelector<HTMLInputElement>('[data-part="input"]')!
    const shown = () => Array.from(root.querySelectorAll<HTMLElement>('[role="option"]')).filter((o) => !o.hidden).map((o) => o.dataset.value)
    // The chosen tag starts with the avatar of its option.
    expect(root.querySelector('[data-part="tag"]')!.firstElementChild!.getAttribute('data-part')).toBe('tag-avatar')
    await type(input, 'binh.tr')
    expect(shown()).toEqual(['u2'])
    await type(input, 'nguyen van')
    expect(shown()).toEqual(['u1'])
    await type(input, 'zzz')
    expect(shown()).toEqual([])
  })

  it('uses up the Enter that chooses, and describes the input by the chosen labels', async () => {
    const host = await mount(markup({ multiple: true, name: 'tags[]' }).replace('<input data-part="input"', '<span id="s-value" hidden data-part="value-text"></span><input data-part="input" aria-describedby="s-value"'))
    const input = host.querySelector<HTMLInputElement>('[data-part="input"]')!
    press(input, 'ArrowDown')
    expect(press(input, 'Enter')).toBe(false)
    press(input, 'ArrowDown')
    press(input, 'Enter')
    await flush()
    expect(host.querySelector('#s-value')!.textContent).toBe('Draft, Review')
  })

  it('Backspace and Delete clear a closed single select with allowClear only', async () => {
    for (const [key, allowClear, left] of [['Backspace', true, ''], ['Delete', true, ''], ['Delete', false, 'draft']] as const) {
      const host = await mount(markup({ value: 'draft', allowClear }))
      press(host.querySelector('[data-part="input"]')!, key)
      await flush()
      expect(hidden(host)).toEqual([`status=${left}`])
    }
  })

  it('an option with an empty value can be chosen', async () => {
    const host = await mount(markup({ value: '' }).replace('data-value="draft"', 'data-value=""'))
    expect(host.querySelector<HTMLElement>('[data-part="value"]')!.hidden).toBe(false)
    expect(host.querySelector('[data-part="value"]')!.textContent).toBe('Draft')
    const none = await mount(markup({ value: '' }))
    expect(none.querySelector<HTMLElement>('[data-part="placeholder"]')!.hidden).toBe(false)
  })
})
