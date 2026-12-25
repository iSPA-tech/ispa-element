import { afterEach, describe, expect, it, vi } from 'vitest'
import '../src/index.ts'
import type { IspaTable } from '../src/table.ts'
import type { IspaTabs } from '../src/tabs.ts'

afterEach(() => void (document.body.innerHTML = ''))

describe('<ispa-tabs>', () => {
  const make = (first = 'false') => {
    document.body.innerHTML = `<ispa-tabs class="ispa-tabs"><div role="tablist">
      <button type="button" role="tab" aria-selected="${first}" class="ispa-tabs__tab ispa-tabs__tab--line">One</button><button type="button" role="tab" aria-disabled="true">Two</button><button type="button" role="tab" id="mine">Three</button>
    </div><div role="tabpanel">1</div><div role="tabpanel">2</div><div role="tabpanel"><input id="deep">3</div></ispa-tabs>`
    const el = document.querySelector<IspaTabs>('ispa-tabs')!
    const heard = vi.fn((event: Event) => (event as CustomEvent).detail.index)
    el.addEventListener('ispa:change', heard)
    return { el, heard, open: () => el.panels.map((panel) => !panel.hidden) }
  }
  const key = (el: Element, name: string) => el.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }))

  it('names the panels, and shows the first tab when the page chose none', () => {
    const { el, open, heard } = make()
    expect(open()).toEqual([true, false, false])
    expect(el.tabs[2]!.getAttribute('aria-controls')).toBe(el.panels[2]!.id)
    expect(el.panels[2]!.getAttribute('aria-labelledby')).toBe('mine')
    expect(el.tabs.map((tab) => tab.tabIndex)).toEqual([0, -1, -1])
    expect(heard).not.toHaveBeenCalled()
  })

  it('chooses with a press or by a script, but never an inactive tab or the same one', () => {
    const { el, open, heard } = make('true')
    el.tabs[1]!.click()
    el.tabs[0]!.click()
    expect(heard).not.toHaveBeenCalled()
    el.tabs[2]!.click()
    expect(open()).toEqual([false, false, true])
    el.select(0)
    expect(heard.mock.results.map((result) => result.value)).toEqual([2, 0])
  })

  it('moves the focus with the arrow keys, past the inactive tab', () => {
    const { el } = make('true')
    el.tabs[0]!.focus()
    key(el.tabs[0]!, 'ArrowRight')
    expect(document.activeElement).toBe(el.tabs[2])
    key(el.tabs[2]!, 'ArrowLeft')
    expect(document.activeElement).toBe(el.tabs[0])
  })

  it('opens the panel whose field asks to be shown', () => {
    const { open } = make('true')
    document.querySelector('#deep')!.dispatchEvent(new CustomEvent('ispa:reveal', { bubbles: true }))
    expect(open()).toEqual([false, false, true])
  })
})

describe('<ispa-table>', () => {
  const box = '<td><input type="checkbox"></td>'
  const make = () => {
    document.body.innerHTML = `<ispa-table><table><thead><tr><th><input type="checkbox"></th>
      <th aria-sort="none"><button class="ispa-table__sort"><span>Name</span></button></th><th aria-sort="none" data-sort="number"><button class="ispa-table__sort">Price</button></th></tr></thead><tbody>
      <tr>${box}<td>Ông</td><td data-value="10">10 đ</td></tr><tr>${box}<td>An</td><td data-value="9">9 đ</td></tr><tr>${box}<td>Ánh</td><td data-value="100">100 đ</td></tr></tbody></table></ispa-table>`
    const el = document.querySelector<IspaTable>('ispa-table')!
    const [name, price] = el.querySelectorAll<HTMLElement>('.ispa-table__sort')
    return { el, name: name!, price: price!, rows: () => [...el.querySelectorAll('tbody tr')].map((row) => row.children[1]!.textContent) }
  }

  it('sorts as text in the language, and back to the order of the page on the third press', () => {
    const { el, name, rows } = make()
    document.documentElement.lang = 'vi'
    name.querySelector('span')!.click()
    expect(rows()).toEqual(['An', 'Ánh', 'Ông'])
    name.click()
    expect(rows()).toEqual(['Ông', 'Ánh', 'An'])
    expect(el.querySelector('[aria-sort="descending"]')).toBe(name.closest('th'))
    name.click()
    expect(rows()).toEqual(['Ông', 'An', 'Ánh'])
  })

  it('sorts numbers by their value, one column at a time', () => {
    const { name, price, rows } = make()
    name.click()
    price.click()
    expect(rows()).toEqual(['An', 'Ông', 'Ánh'])
    expect(name.closest('th')!.getAttribute('aria-sort')).toBe('none')
  })

  it('leaves the rows to a page that sorts on the server', () => {
    const { el, name, rows } = make()
    const heard = vi.fn((event: Event) => event.preventDefault())
    el.addEventListener('ispa:sort', heard)
    name.click()
    expect((heard.mock.calls[0]![0] as CustomEvent).detail).toEqual({ column: 1, order: 'ascending' })
    expect(rows()).toEqual(['Ông', 'An', 'Ánh'])
  })

  it('chooses rows, all of them, and says which', () => {
    const { el } = make()
    const heard = vi.fn((event: Event) => (event as CustomEvent).detail.rows.length)
    el.addEventListener('ispa:select', heard)
    const [all, first] = el.querySelectorAll<HTMLInputElement>('input')
    first!.click()
    expect(all!.indeterminate).toBe(true)
    expect(el.selected.map((row) => row.cells[1]!.textContent)).toEqual(['Ông'])
    all!.click()
    expect(el.querySelectorAll('tr[aria-selected="true"]')).toHaveLength(3)
    all!.click()
    expect(heard.mock.results.map((result) => result.value)).toEqual([1, 3, 0])
  })
})
