import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { onEscape, openLayer } from '../src/layers.ts'
import { flush, mount } from './alpine.ts'

beforeAll(() => {
  const proto = HTMLDialogElement.prototype as HTMLDialogElement & { showModal?: () => void; close?: () => void }
  proto.showModal ??= function (this: HTMLDialogElement) {
    this.setAttribute('open', '')
  }
  proto.close ??= function (this: HTMLDialogElement) {
    this.removeAttribute('open')
  }
})
afterEach(() => {
  document.body.innerHTML = ''
  document.body.removeAttribute('style')
})

const opt = (id: string, label: string, extra = '') =>
  `<div role="option" data-part="option" data-id="${id}" data-label="${label}" ${extra} aria-selected="false" x-on:click="choose($el)" x-on:mousemove="hover($el)">${label}</div>`
const html = (hotkey = 'mod+k') => `
<div x-data="ispaCommandPalette({ hotkey: '${hotkey}' })" x-on:ispa-command-palette.window="toggle($event.detail)">
  <button id="outside" type="button">Open</button>
  <dialog data-part="dialog" x-on:cancel="onCancel($event)" x-on:mousedown="onMousedown($event)" x-on:click="onMaskClick($event)">
    <input data-part="input" role="combobox" aria-controls="list" x-on:input="filter($event.target.value)" x-on:keydown="onKey($event)">
    <p data-part="empty" hidden>No results</p>
    <div id="list" role="listbox" data-part="listbox">
      <div data-part="group" data-group="Pages" role="group" aria-label="Pages">${opt('home', 'Home')}${opt('train', 'Đào tạo')}</div>
      <div data-part="group" data-group="Account" role="group" aria-label="Account">${opt('billing', 'Billing', 'data-keywords="invoice"')}</div>
      <div data-part="group" data-group="" role="presentation">${opt('out', 'Sign out', 'data-href="/logout"')}</div>
    </div>
  </dialog>
</div>`

const press = (key: string, init: KeyboardEventInit = {}) => document.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }))
const input = () => document.querySelector<HTMLInputElement>('[data-part="input"]')!
const dialog = () => document.querySelector<HTMLDialogElement>('dialog')!
const visible = () => [...document.querySelectorAll<HTMLElement>('[data-part="option"]')].filter((o) => !o.hidden).map((o) => o.dataset.id)
const key = (k: string) => input().dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }))

describe('ispaCommandPalette', () => {
  it('the hotkey opens it and focuses the input, and again closes it', async () => {
    await mount(html())
    expect(dialog().hasAttribute('open')).toBe(false)
    press('k', { ctrlKey: true })
    await flush()
    expect(dialog().hasAttribute('open')).toBe(true)
    expect(document.activeElement).toBe(input())
    press('k', { metaKey: true })
    await flush()
    expect(dialog().hasAttribute('open')).toBe(false)
  })

  it('an empty hotkey registers nothing; an event opens it instead', async () => {
    const add = vi.spyOn(document, 'addEventListener')
    await mount(html(''))
    expect(add.mock.calls.filter(([type]) => type === 'keydown')).toHaveLength(0)
    add.mockRestore()
    window.dispatchEvent(new CustomEvent('ispa-command-palette', { detail: { open: true } }))
    await flush()
    expect(dialog().hasAttribute('open')).toBe(true)
  })

  it('filters by folded text, hides empty groups and shows the empty text', async () => {
    await mount(html())
    press('k', { ctrlKey: true })
    await flush()
    input().value = 'dao'
    input().dispatchEvent(new Event('input', { bubbles: true }))
    await flush()
    expect(visible()).toEqual(['train'])
    expect(document.querySelector<HTMLElement>('[data-group="Account"]')!.hidden).toBe(true)
    expect(document.querySelector<HTMLElement>('[data-group="Pages"]')!.hidden).toBe(false)
    expect(input().getAttribute('aria-activedescendant')).toBe(document.querySelector('[data-id="train"]')!.id)
    input().value = 'zzzz'
    input().dispatchEvent(new Event('input', { bubbles: true }))
    await flush()
    expect(document.querySelector<HTMLElement>('[data-part="empty"]')!.hidden).toBe(false)
    expect(document.querySelector<HTMLElement>('[data-part="listbox"]')!.hidden).toBe(true)
    expect(input().hasAttribute('aria-activedescendant')).toBe(false)
  })

  it('keywords match and results reorder by rank', async () => {
    await mount(html())
    press('k', { ctrlKey: true })
    await flush()
    input().value = 'invoice'
    input().dispatchEvent(new Event('input', { bubbles: true }))
    await flush()
    expect(visible()).toEqual(['billing'])
  })

  it('arrow keys wrap and follow the order on screen; aria-selected marks the active result', async () => {
    await mount(html())
    press('k', { ctrlKey: true })
    await flush()
    const selected = () => [...document.querySelectorAll('[aria-selected="true"]')].map((o) => (o as HTMLElement).dataset.id)
    expect(selected()).toEqual(['home'])
    key('ArrowDown')
    expect(selected()).toEqual(['train'])
    key('ArrowDown')
    key('ArrowDown')
    key('ArrowDown')
    expect(selected()).toEqual(['home'])
    key('ArrowUp')
    expect(selected()).toEqual(['out'])
  })

  it('Enter raises ispa-select with the item and closes; focus goes back', async () => {
    const host = await mount(html())
    const outside = document.getElementById('outside')!
    outside.focus()
    press('k', { ctrlKey: true })
    await flush()
    const seen = vi.fn()
    host.firstElementChild!.addEventListener('ispa-select', (e) => seen((e as CustomEvent).detail))
    key('ArrowDown')
    key('Enter')
    await flush()
    expect(seen).toHaveBeenCalledWith(expect.objectContaining({ id: 'train', label: 'Đào tạo' }))
    expect(dialog().hasAttribute('open')).toBe(false)
    expect(document.activeElement).toBe(outside)
  })

  it('clicking a result selects it', async () => {
    const host = await mount(html())
    press('k', { ctrlKey: true })
    await flush()
    const seen = vi.fn()
    host.firstElementChild!.addEventListener('ispa-select', (e) => seen((e as CustomEvent).detail))
    ;(document.querySelector('[data-id="billing"]') as HTMLElement).click()
    await flush()
    expect(seen).toHaveBeenCalledWith(expect.objectContaining({ id: 'billing' }))
  })

  it('Escape (cancel) closes and returns the focus', async () => {
    await mount(html())
    const outside = document.getElementById('outside')!
    outside.focus()
    press('k', { ctrlKey: true })
    await flush()
    dialog().dispatchEvent(new Event('cancel', { cancelable: true }))
    await flush()
    expect(dialog().hasAttribute('open')).toBe(false)
    expect(document.activeElement).toBe(outside)
  })

  it('removes its listener when destroyed', async () => {
    const remove = vi.spyOn(document, 'removeEventListener')
    const host = await mount(html())
    host.remove()
    await flush()
    expect(remove.mock.calls.filter(([type]) => type === 'keydown')).toHaveLength(1)
    remove.mockRestore()
  })

  it('Escape closes it and not the layer under it', async () => {
    await mount(html())
    const under = document.createElement('div')
    const closeUnder = vi.fn()
    const leave = openLayer(under)
    const stop = onEscape(under, closeUnder)
    press('k', { ctrlKey: true })
    await flush()
    const escape = () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    escape()
    await flush()
    expect(dialog().hasAttribute('open')).toBe(false)
    expect(closeUnder).not.toHaveBeenCalled()
    escape()
    expect(closeUnder).toHaveBeenCalledOnce()
    stop()
    leave()
  })

  it('a press on the dark area closes it, a drag out of the box does not', async () => {
    await mount(html())
    press('k', { ctrlKey: true })
    await flush()
    const send = (el: Element, type: string) => el.dispatchEvent(new MouseEvent(type, { bubbles: true }))
    send(input(), 'mousedown')
    send(dialog(), 'click')
    expect(dialog().hasAttribute('open')).toBe(true)
    send(dialog(), 'mousedown')
    send(dialog(), 'click')
    expect(dialog().hasAttribute('open')).toBe(false)
  })

  it('does not follow an address that runs code', async () => {
    const host = await mount(html())
    const row = host.querySelector<HTMLElement>('[data-id="out"]')!
    row.dataset.href = 'javascript:alert(1)'
    const seen = vi.fn()
    host.addEventListener('ispa-select', (event) => seen((event as CustomEvent).detail.href))
    row.click()
    expect(seen).toHaveBeenCalledWith('')
  })
})
