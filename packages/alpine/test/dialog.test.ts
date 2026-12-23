import Alpine from 'alpinejs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import './dialog-polyfill.ts'
import { ispaDialog } from '../src/dialog.ts'
import { onEscape, openLayer } from '../src/layers.ts'
import { flush, mount } from './alpine.ts'

Alpine.data('ispaDialog', ispaDialog)

afterEach(() => {
  document.body.innerHTML = ''
  document.body.removeAttribute('style')
})

/** What the Blade `modal` and `drawer` views render, reduced to the parts the component works on. */
const dialogMarkup = (id: string, config = "{ event: 'cancel' }", extra = '') => `
  <dialog id="${id}" ${extra} x-data="ispaDialog(${config})" x-on:cancel="onCancel($event)" x-on:mousedown="onMousedown($event)" x-on:click="onClick($event)"
    x-on:ispa-dialog-open.window="onRequest($event, true)" x-on:ispa-dialog-close.window="onRequest($event, false)">
    <div data-mask data-part="wrap"><div data-mask data-part="layout"><div data-part="panel">
      <div data-part="body"><button type="button" data-part="inner">Inner</button></div>
      <button type="button" data-part="cancel" x-on:click="cancel($event)">Cancel</button>
      <button type="button" data-part="ok" x-on:click="ok($event)">OK</button>
      <button type="button" data-part="close" x-on:click="cancel($event)">Close</button>
    </div></div></div>
  </dialog>`
const opener = (id: string) => `<button type="button" x-data id="open-${id}" x-on:click="$dispatch('ispa-dialog-open', { id: '${id}' })">Open ${id}</button>`

const dialog = (id: string) => document.getElementById(id) as HTMLDialogElement
const isOpen = (id: string) => dialog(id).hasAttribute('open')
const click = (el: Element | null) => (el as HTMLElement).click()
const part = (id: string, name: string) => dialog(id).querySelector(`[data-part="${name}"]`)
const press = (key = 'Escape') => document.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))

describe('ispaDialog', () => {
  it('opens by id from any element and gives the focus back to it on close', async () => {
    await mount(`${opener('a')}${dialogMarkup('a')}`)
    const trigger = document.getElementById('open-a')!
    trigger.focus()
    click(trigger)
    await flush()
    expect(isOpen('a')).toBe(true)
    click(part('a', 'cancel'))
    await flush()
    expect(isOpen('a')).toBe(false)
    expect(document.activeElement).toBe(trigger)
    // Close by id from outside, too.
    click(trigger)
    await flush()
    window.dispatchEvent(new CustomEvent('ispa-dialog-close', { detail: { id: 'a' } }))
    await flush()
    expect(isOpen('a')).toBe(false)
    // An event for another id does nothing.
    window.dispatchEvent(new CustomEvent('ispa-dialog-open', { detail: { id: 'other' } }))
    await flush()
    expect(isOpen('a')).toBe(false)
  })

  it('dialog Escape closes only the topmost', async () => {
    await mount(`${opener('a')}${opener('b')}${dialogMarkup('a')}${dialogMarkup('b')}`)
    click(document.getElementById('open-a'))
    click(document.getElementById('open-b'))
    await flush()
    expect(isOpen('a') && isOpen('b')).toBe(true)
    press()
    await flush()
    expect(isOpen('b')).toBe(false)
    expect(isOpen('a')).toBe(true)
    press()
    await flush()
    expect(isOpen('a')).toBe(false)
  })

  it('a layer inside the modal (a dropdown) closes before the modal does', async () => {
    await mount(`${opener('a')}${dialogMarkup('a')}`)
    click(document.getElementById('open-a'))
    await flush()
    const inner = document.createElement('div')
    const closeInner = vi.fn()
    const release = openLayer(inner)
    const stop = onEscape(inner, () => {
      closeInner()
      release()
      stop()
    })
    press()
    await flush()
    expect(closeInner).toHaveBeenCalledTimes(1)
    expect(isOpen('a')).toBe(true)
    press()
    await flush()
    expect(isOpen('a')).toBe(false)
  })

  it('routes the native cancel event (Escape in the browser) through the stack', async () => {
    await mount(`${opener('a')}${opener('b')}${dialogMarkup('a')}${dialogMarkup('b')}`)
    click(document.getElementById('open-a'))
    click(document.getElementById('open-b'))
    await flush()
    // The lower dialog is not topmost: the browser's cancel is prevented and nothing closes.
    const lower = new Event('cancel', { cancelable: true })
    dialog('a').dispatchEvent(lower)
    await flush()
    expect(lower.defaultPrevented).toBe(true)
    expect(isOpen('a')).toBe(true)
    const upper = new Event('cancel', { cancelable: true })
    dialog('b').dispatchEvent(upper)
    await flush()
    expect(upper.defaultPrevented).toBe(true)
    expect(isOpen('b')).toBe(false)
  })

  it('keyboard: false ignores Escape but never lets the browser close it', async () => {
    await mount(`${opener('a')}${dialogMarkup('a', "{ event: 'cancel', keyboard: false }")}`)
    click(document.getElementById('open-a'))
    await flush()
    press()
    const native = new Event('cancel', { cancelable: true })
    dialog('a').dispatchEvent(native)
    await flush()
    expect(native.defaultPrevented).toBe(true)
    expect(isOpen('a')).toBe(true)
    click(part('a', 'cancel'))
    await flush()
    expect(isOpen('a')).toBe(false)
  })

  it('a click on the dark area closes it; a drag that ends there does not; mask-closable false ignores it', async () => {
    await mount(`${opener('a')}${dialogMarkup('a')}${opener('b')}${dialogMarkup('b', "{ event: 'cancel', maskClosable: false }")}`)
    click(document.getElementById('open-a'))
    await flush()
    const mask = dialog('a').querySelector<HTMLElement>('[data-part="layout"]')!
    // Press inside the panel, release on the dark area: a text selection, not a click on the mask.
    part('a', 'inner')!.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
    mask.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await flush()
    expect(isOpen('a')).toBe(true)
    mask.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
    mask.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await flush()
    expect(isOpen('a')).toBe(false)

    click(document.getElementById('open-b'))
    await flush()
    const pinned = dialog('b').querySelector<HTMLElement>('[data-part="layout"]')!
    pinned.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
    pinned.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await flush()
    expect(isOpen('b')).toBe(true)
  })

  it('raises ok and cancel as events the page can stop, and closes unless it does', async () => {
    const host = await mount(`${opener('a')}${dialogMarkup('a')}`)
    const seen: string[] = []
    dialog('a').addEventListener('ispa-ok', (event) => {
      seen.push('ok')
      if (dialog('a').dataset.hold) event.preventDefault()
    })
    dialog('a').addEventListener('ispa-cancel', () => seen.push('cancel'))
    dialog('a').addEventListener('ispa-after-close', () => seen.push('after'))
    click(document.getElementById('open-a'))
    await flush()
    dialog('a').dataset.hold = '1'
    click(part('a', 'ok'))
    await flush()
    expect(isOpen('a')).toBe(true)
    delete dialog('a').dataset.hold
    click(part('a', 'ok'))
    await flush()
    expect(isOpen('a')).toBe(false)
    click(document.getElementById('open-a'))
    await flush()
    click(part('a', 'close'))
    await flush()
    expect(seen).toEqual(['ok', 'ok', 'after', 'cancel', 'after'])
    expect(host).toBeTruthy()
  })

  it('a submit OK button raises ok but leaves closing to the form', async () => {
    await mount(`${opener('a')}${dialogMarkup('a')}`)
    const ok = part('a', 'ok') as HTMLButtonElement
    ok.type = 'submit'
    const raised = vi.fn()
    dialog('a').addEventListener('ispa-ok', raised)
    click(document.getElementById('open-a'))
    await flush()
    click(ok)
    await flush()
    expect(raised).toHaveBeenCalledTimes(1)
    expect(isOpen('a')).toBe(true)
  })

  it('a drawer raises close, not cancel', async () => {
    await mount(`${opener('d')}${dialogMarkup('d', "{ event: 'close' }")}`)
    const raised: string[] = []
    dialog('d').addEventListener('ispa-close', () => raised.push('close'))
    dialog('d').addEventListener('ispa-cancel', () => raised.push('cancel'))
    click(document.getElementById('open-d'))
    await flush()
    press()
    await flush()
    expect(raised).toEqual(['close'])
    expect(isOpen('d')).toBe(false)
  })

  it('upgrades a dialog rendered open to a modal one', async () => {
    const spy = vi.spyOn(HTMLDialogElement.prototype, 'showModal')
    await mount(dialogMarkup('a', "{ event: 'cancel' }", 'open'))
    expect(spy).toHaveBeenCalledTimes(1)
    expect(isOpen('a')).toBe(true)
    press()
    await flush()
    expect(isOpen('a')).toBe(false)
    spy.mockRestore()
  })

  it('locks the scroll of the page once for nested dialogs and gives it back', async () => {
    document.body.style.overflow = 'auto'
    await mount(`${opener('a')}${opener('b')}${dialogMarkup('a')}${dialogMarkup('b')}`)
    click(document.getElementById('open-a'))
    click(document.getElementById('open-b'))
    await flush()
    expect(document.body.style.overflow).toBe('hidden')
    press()
    await flush()
    expect(document.body.style.overflow).toBe('hidden')
    press()
    await flush()
    expect(document.body.style.overflow).toBe('auto')
  })

  it('a dialog the browser closed in spite of the page is shown again, and can be closed and opened later', async () => {
    await mount(`${opener('a')}${dialogMarkup('a', "{ event: 'cancel', keyboard: false }")}`)
    click(document.getElementById('open-a'))
    await flush()
    const key = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
    dialog('a').dispatchEvent(key)
    expect(key.defaultPrevented).toBe(true)
    // The second Escape in the browser: a `cancel` that cannot be prevented, then `close`.
    dialog('a').dispatchEvent(new Event('cancel'))
    dialog('a').close()
    await flush()
    expect(isOpen('a')).toBe(true)
    click(part('a', 'cancel'))
    await flush()
    expect(isOpen('a')).toBe(false)
    expect(document.body.style.overflow).toBe('')
    click(document.getElementById('open-a'))
    await flush()
    expect(isOpen('a')).toBe(true)
  })

  it('a native close without a cancel raises the request and releases the page', async () => {
    const host = await mount(`${opener('a')}${dialogMarkup('a')}`)
    const seen: string[] = []
    for (const name of ['ispa-cancel', 'ispa-after-close']) host.addEventListener(name, () => seen.push(name))
    click(document.getElementById('open-a'))
    await flush()
    dialog('a').close()
    await flush()
    expect(seen).toEqual(['ispa-cancel', 'ispa-after-close'])
    expect(document.body.style.overflow).toBe('')
  })
})
