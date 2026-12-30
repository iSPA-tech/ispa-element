import Alpine from 'alpinejs'
import { afterEach, describe, expect, it } from 'vitest'
import { flush, mount } from './alpine.ts'

afterEach(() => {
  document.body.innerHTML = ''
})

const row = (key: string, label: string) =>
  `<li data-key="${key}" data-label="${label}"><button type="button" data-part="handle" aria-pressed="false">h</button><span>${label}</span><input type="hidden" name="order[]" value="${key}"></li>`
const html = () => `
<div x-data="ispaSortableList({})">
  <ul data-part="list">${row('a', 'Mass times')}${row('b', 'Lễ Giáng Sinh')}${row('c', 'Contact')}</ul>
  <div data-part="live" aria-live="assertive"></div>
</div>`

const root = (host: HTMLElement) => host.firstElementChild as HTMLElement
const handles = (host: HTMLElement) => [...host.querySelectorAll<HTMLElement>('[data-part="handle"]')]
const keys = (host: HTMLElement) => [...host.querySelectorAll<HTMLElement>('li')].map((li) => li.dataset.key)
const posted = (host: HTMLElement) => [...host.querySelectorAll<HTMLInputElement>('input[name="order[]"]')].map((i) => i.value)
const live = (host: HTMLElement) => host.querySelector('[data-part="live"]')!.textContent
const press = (el: Element, key: string) => el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))

describe('ispaSortableList', () => {
  it('runs the keyboard sequence, announces each step and raises one change on the drop', async () => {
    const host = await mount(html())
    const seen: unknown[] = []
    root(host).addEventListener('ispa-sortable-list-change', (e) => seen.push((e as CustomEvent).detail))
    handles(host)[0]!.focus()
    press(handles(host)[0]!, ' ')
    expect(handles(host)[0]!.getAttribute('aria-pressed')).toBe('true')
    expect(live(host)).toBe('Mass times picked up, position 1 of 3.')
    press(handles(host)[0]!, 'ArrowDown')
    expect(live(host)).toBe('Mass times, position 2 of 3.')
    expect(keys(host)).toEqual(['b', 'a', 'c'])
    expect(document.activeElement).toBe(handles(host)[1])
    expect(seen).toEqual([])
    press(handles(host)[1]!, 'End')
    expect(keys(host)).toEqual(['b', 'c', 'a'])
    press(handles(host)[2]!, 'Enter')
    await flush()
    expect(live(host)).toBe('Mass times dropped at position 3 of 3.')
    expect(seen).toEqual([{ from: 0, to: 2, order: ['b', 'c', 'a'] }])
    expect(handles(host)[2]!.getAttribute('aria-pressed')).toBe('false')
  })

  it('moves the hidden inputs with the rows, so a form posts the new order', async () => {
    const host = await mount(html())
    press(handles(host)[2]!, ' ')
    press(handles(host)[2]!, 'Home')
    press(handles(host)[0]!, ' ')
    expect(posted(host)).toEqual(['c', 'a', 'b'])
  })

  it('Escape puts the row back and raises nothing', async () => {
    const host = await mount(html())
    const seen: unknown[] = []
    root(host).addEventListener('ispa-sortable-list-change', (e) => seen.push(e))
    press(handles(host)[0]!, ' ')
    press(handles(host)[0]!, 'ArrowDown')
    press(handles(host)[1]!, 'Escape')
    expect(keys(host)).toEqual(['a', 'b', 'c'])
    expect(live(host)).toBe('Move cancelled. Mass times is back at position 1.')
    expect(seen).toEqual([])
    expect(handles(host)[0]!.getAttribute('aria-pressed')).toBe('false')
  })

  it('Tab drops the row and is not prevented', async () => {
    const host = await mount(html())
    const seen: unknown[] = []
    root(host).addEventListener('ispa-sortable-list-change', (e) => seen.push((e as CustomEvent).detail))
    press(handles(host)[1]!, ' ')
    press(handles(host)[1]!, 'ArrowUp')
    const tab = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })
    handles(host)[0]!.dispatchEvent(tab)
    expect(tab.defaultPrevented).toBe(false)
    expect(seen).toEqual([{ from: 1, to: 0, order: ['b', 'a', 'c'] }])
  })

  it('uses the strings of the page', async () => {
    const host = await mount(html().replace('ispaSortableList({})', `ispaSortableList({ picked: 'Đã nhấc {label}: vị trí {position}/{total}.' })`))
    press(handles(host)[1]!, 'Enter')
    expect(live(host)).toBe('Đã nhấc Lễ Giáng Sinh: vị trí 2/3.')
  })

  it('two presses move an item, also after a keyboard pick up', async () => {
    const host = await mount(html())
    const tap = (i: number) => {
      const handle = handles(host)[i]!
      handle.dispatchEvent(Object.assign(new Event('pointerdown', { bubbles: true, cancelable: true }), { button: 0, pointerId: 1, clientY: 0, pointerType: 'touch' }))
      document.dispatchEvent(Object.assign(new Event('pointerup'), { pointerId: 1 }))
      handle.click()
    }
    tap(0)
    expect(handles(host)[0]!.getAttribute('aria-pressed')).toBe('true')
    tap(2)
    expect(live(host)).toBe('Mass times dropped at position 3 of 3.')
    expect(handles(host)[2]!.getAttribute('aria-pressed')).toBe('false')
  })

  it('a reset goes back to the first order also after Alpine started again on the same list', async () => {
    const host = await mount(`<form>${html()}</form>`)
    const order = () => [...host.querySelectorAll('li')].map((row) => row.textContent)
    const first = order()
    const list = host.querySelector('ul, ol')!
    list.append(host.querySelector('li')!)
    const root = host.querySelector<HTMLElement>('[x-data]')!
    Alpine.destroyTree(root)
    Alpine.initTree(root)
    host.querySelector('form')!.reset()
    await flush()
    expect(order()).toEqual(first)
  })
})
