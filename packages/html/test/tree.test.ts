import { afterEach, describe, expect, it, vi } from 'vitest'
import '../src/index.ts'
import type { IspaTree } from '../src/tree.ts'

const PLAIN = `<ul><li data-key="docs" data-open>Documents <ul><li data-key="a">Contract</li><li data-key="b">Archive<ul><li data-key="b1">2025</li></ul></li><li data-key="c" data-disabled>Locked</li></ul></li><li data-key="pics"><a href="#pics">Pictures</a></li></ul>`
const box = (value: string, more = '') => `<label><input type="checkbox" name="file" value="${value}" ${more}> ${value}</label>`
const CHECKS = `<ul><li data-open>${box('docs')}<ul><li>${box('a')}</li><li>${box('b')}</li><li>${box('c', 'disabled')}</li></ul></li></ul>`

const make = (list: string, tag = '') => {
  document.body.innerHTML = `<form><ispa-tree class="ispa-tree" aria-label="Files" ${tag}>${list}</ispa-tree></form>`
  const el = document.querySelector<IspaTree>('ispa-tree')!
  const heard = vi.fn()
  for (const name of ['select', 'toggle', 'load']) el.addEventListener(`ispa:${name}`, (event) => heard(name, (event as CustomEvent).detail.key))
  return { el, heard, keys: () => rows().map((row) => row.dataset.key), form: document.querySelector('form')! }
}
const rows = () => [...document.querySelectorAll<HTMLElement>('[role="treeitem"]')]
const row = (key: string) => rows().find((el) => el.dataset.key === key)!
const part = (key: string, name: string) => row(key).querySelector<HTMLElement>(`[data-part="${name}"]`)!
const press = (key: string) => {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })
  document.activeElement!.dispatchEvent(event)
  return event
}
afterEach(() => void (document.body.innerHTML = ''))

describe('ispa-tree', () => {
  it('draws the list as a tree with one tab stop, and takes everything back', () => {
    const { el, keys } = make(PLAIN)
    const list = el.querySelector('ul')!
    expect(list.hidden).toBe(true)
    expect(el.getAttribute('role')).toBe('tree')
    expect(keys()).toEqual(['docs', 'a', 'b', 'c', 'pics'])
    expect(row('b').getAttribute('aria-level')).toBe('2')
    expect([row('b').getAttribute('aria-posinset'), row('b').getAttribute('aria-setsize')]).toEqual(['2', '3'])
    expect(row('docs').getAttribute('aria-expanded')).toBe('true')
    expect(row('a').hasAttribute('aria-expanded')).toBe(false)
    expect(row('c').getAttribute('aria-disabled')).toBe('true')
    expect(rows().filter((r) => r.tabIndex === 0)).toHaveLength(1)
    expect(row('docs').textContent).toBe('Documents')
    el.remove()
    expect(el.innerHTML.replaceAll('=""', '')).toBe(PLAIN)
    expect(el.hasAttribute('role')).toBe(false)
  })

  it('opens and closes, and writes that in the list', () => {
    const { el, heard, keys } = make(PLAIN)
    part('b', 'switcher').click()
    expect(keys()).toEqual(['docs', 'a', 'b', 'b1', 'c', 'pics'])
    expect(el.querySelector('li[data-key="b"]')!.hasAttribute('data-open')).toBe(true)
    part('docs', 'switcher').click()
    expect(keys()).toEqual(['docs', 'pics'])
    expect(heard.mock.calls).toEqual([['toggle', 'b'], ['toggle', 'docs']])
  })

  it('selects one item, and a second press lets go of it', () => {
    const { el, heard } = make(PLAIN)
    row('a').click()
    row('b').click()
    expect(row('b').getAttribute('aria-selected')).toBe('true')
    expect([...el.querySelectorAll('li[data-selected]')].map((li) => (li as HTMLElement).dataset.key)).toEqual(['b'])
    row('b').click()
    row('c').click()
    expect(el.querySelector('li[data-selected]')).toBeNull()
    expect(heard.mock.calls).toEqual([['select', 'a'], ['select', 'b'], ['select', 'b']])
  })

  it('moves with the arrow keys and follows a link', () => {
    make(PLAIN)
    row('docs').focus()
    for (const [key, at] of [['ArrowRight', 'a'], ['ArrowDown', 'b'], ['ArrowRight', 'b'], ['ArrowRight', 'b1'], ['ArrowLeft', 'b'], ['End', 'pics'], ['Home', 'docs']] as const) {
      expect(press(key).defaultPrevented).toBe(true)
      expect((document.activeElement as HTMLElement).dataset.key).toBe(at)
    }
    const followed = vi.fn((event: Event) => event.preventDefault())
    row('pics').querySelector('a')!.addEventListener('click', followed)
    row('pics').focus()
    press('Enter')
    expect(followed).toHaveBeenCalledTimes(1)
    expect(row('pics').querySelector('a')!.tabIndex).toBe(-1)
  })

  it('checks the children with their parent, and the form sends the native boxes', () => {
    const { el, form } = make(CHECKS)
    const heard = vi.fn()
    el.addEventListener('change', heard)
    part('a', 'checkbox').click()
    expect(row('docs').getAttribute('aria-checked')).toBe('mixed')
    expect(el.querySelector<HTMLInputElement>('input[value="docs"]')!.indeterminate).toBe(true)
    part('b', 'checkbox').click()
    // The disabled one is not checked, so the parent is not either.
    expect(new FormData(form).getAll('file')).toEqual(['a', 'b'])
    part('c', 'checkbox').click()
    expect(heard).toHaveBeenCalledTimes(2)
    row('docs').focus()
    press(' ')
    expect(new FormData(form).getAll('file')).toEqual([])
  })

  it('asks for the children of a lazy item once', () => {
    const { el, heard, keys } = make('<ul><li data-key="p" data-lazy>Hue</li></ul>')
    part('p', 'switcher').click()
    expect(row('p').getAttribute('aria-busy')).toBe('true')
    part('p', 'switcher').click()
    expect(heard.mock.calls).toEqual([['toggle', 'p'], ['load', 'p']])
    el.querySelector('li')!.insertAdjacentHTML('beforeend', '<ul><li data-key="p1">Phu Hoi</li></ul>')
    el.refresh()
    expect(keys()).toEqual(['p', 'p1'])
    expect(row('p').hasAttribute('aria-busy')).toBe(false)
    part('p', 'switcher').click()
    part('p', 'switcher').click()
    expect(heard.mock.calls.filter(([name]) => name === 'load')).toHaveLength(1)
  })

  it('closes a lazy item again when nothing came, so it can be tried again', () => {
    const { el } = make('<ul><li data-key="p" data-lazy>Hue</li></ul>')
    part('p', 'switcher').click()
    el.refresh()
    expect(row('p').getAttribute('aria-expanded')).toBe('false')
  })

  it('keeps the focus on its row after a refresh', () => {
    const { el } = make(PLAIN)
    row('b').focus()
    el.querySelector('li[data-key="a"]')!.remove()
    el.refresh()
    expect((document.activeElement as HTMLElement).dataset.key).toBe('b')
  })

  it('sends a saved key of an item that is not loaded, until the item is unticked, and hands it to the box that loads', async () => {
    const saved = (key: string) => `<input type="hidden" data-part="unloaded" name="file" value="${key}">`
    const { el, form } = make(`<ul><li data-lazy>${box('books')}${saved('write')}</li><li>${box('pages')}</li></ul>`)
    el.prepend(document.createRange().createContextualFragment(saved('old')))
    el.refresh()
    const sent = () => new FormData(form).getAll('file').sort()
    expect(sent()).toEqual(['old', 'write'])
    expect([row('books').getAttribute('aria-checked'), el.dataset.unplaced]).toEqual(['mixed', '1'])
    part('books', 'checkbox').click()
    part('books', 'checkbox').click()
    expect(sent()).toEqual(['old'])
    form.reset()
    await new Promise((done) => setTimeout(done))
    expect(sent()).toEqual(['old', 'write'])
    expect(row('books').getAttribute('aria-checked')).toBe('mixed')
    el.querySelector('li')!.insertAdjacentHTML('beforeend', `<ul><li>${box('write')}</li><li>${box('delete')}</li></ul>`)
    el.refresh()
    expect(sent()).toEqual(['old', 'write'])
    form.reset()
    await new Promise((done) => setTimeout(done))
    expect(sent()).toEqual(['old', 'write'])
  })

  it('draws the boxes again after a reset of the form', async () => {
    const { form } = make(`<ul><li>${box('a', 'checked')}</li></ul>`)
    part('a', 'checkbox').click()
    expect(row('a').getAttribute('aria-checked')).toBe('false')
    form.reset()
    await new Promise((done) => setTimeout(done))
    expect([row('a').getAttribute('aria-checked'), new FormData(form).getAll('file')]).toEqual(['true', ['a']])
  })
})

it('draws the rows again after a reset of the form around it', async () => {
  const { form } = make(CHECKS)
  row('a').focus()
  press(' ')
  expect(row('a').getAttribute('aria-checked')).toBe('true')
  form.reset()
  await new Promise((resolve) => setTimeout(resolve))
  expect(form.querySelectorAll('input:checked').length).toBe(0)
  expect([row('a'), row('docs')].map((el) => el.getAttribute('aria-checked'))).toEqual(['false', 'false'])
})
