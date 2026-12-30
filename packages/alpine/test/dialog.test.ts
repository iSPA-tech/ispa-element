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

  it('gives the focus to the named opener when the page came with the dialog open, and to the pressed button otherwise', async () => {
    const page = `<input id="search"><button type="button" id="row-2">Row 2</button>${opener('a')}`
    const host = await mount(page)
    // An autofocus on the page behind did not open the dialog.
    document.getElementById('search')!.focus()
    host.insertAdjacentHTML('beforeend', dialogMarkup('a', "{ event: 'cancel', opener: 'row-2' }", 'open'))
    await flush()
    expect(isOpen('a')).toBe(true)
    click(part('a', 'cancel'))
    await flush()
    expect(document.activeElement?.id).toBe('row-2')
    const trigger = document.getElementById('open-a')!
    trigger.focus()
    click(trigger)
    await flush()
    click(part('a', 'cancel'))
    await flush()
    expect(document.activeElement).toBe(trigger)
    // Opened by the page while nothing has the focus.
    trigger.blur()
    window.dispatchEvent(new CustomEvent('ispa-dialog-open', { detail: { id: 'a' } }))
    await flush()
    click(part('a', 'cancel'))
    await flush()
    expect(document.activeElement?.id).toBe('row-2')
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

describe('ispa-ok with wait(promise)', () => {
  type Answer = { fulfil: () => void; reject: () => void }
  // What the Blade modal binds to `waiting`, and its form.
  const markup = (extra = '') =>
    dialogMarkup('a')
      .replace('data-part="cancel"', 'data-part="cancel" x-bind:disabled="waiting"')
      .replace('data-part="close"', 'data-part="close" x-bind:disabled="waiting"')
      .replace('data-part="ok"', `data-part="ok" ${extra}`)

  /** An open dialog whose page answers each OK later. */
  async function setup(html = markup()) {
    await mount(`${opener('a')}${html}`)
    const answers: Answer[] = []
    const events: string[] = []
    dialog('a').addEventListener('ispa-ok', (event) => {
      events.push('ok')
      ;(event as CustomEvent).detail.wait(new Promise<void>((resolve, reject) => answers.push({ fulfil: resolve, reject: () => reject(new Error('no')) })))
    })
    for (const name of ['cancel', 'after-close']) dialog('a').addEventListener(`ispa-${name}`, () => events.push(name))
    click(document.getElementById('open-a'))
    await flush()
    return { answers, events }
  }
  const ok = () => part('a', 'ok')!
  const busy = () => [ok().getAttribute('aria-busy'), ok().getAttribute('aria-disabled')]
  const pageSays = async (what: 'open' | 'close') => {
    window.dispatchEvent(new CustomEvent(`ispa-dialog-${what}`, { detail: { id: 'a' } }))
    await flush()
  }
  const ways: Record<string, () => void> = {
    Cancel: () => click(part('a', 'cancel')),
    'the corner button': () => click(part('a', 'close')),
    Escape: () => press(),
    'the cancel event of the browser': () => void dialog('a').dispatchEvent(new Event('cancel', { cancelable: true })),
    'a press on the dark area': () => {
      part('a', 'layout')!.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
      part('a', 'layout')!.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    },
  }

  it('shows OK busy, takes no second press, and closes when the promise fulfils', async () => {
    const { answers, events } = await setup()
    click(ok())
    await flush()
    expect(busy()).toEqual(['true', 'true'])
    expect((part('a', 'cancel') as HTMLButtonElement).disabled && (part('a', 'close') as HTMLButtonElement).disabled).toBe(true)
    click(ok())
    await flush()
    expect(events).toEqual(['ok'])
    expect(isOpen('a')).toBe(true)
    answers[0]!.fulfil()
    await flush()
    expect(isOpen('a')).toBe(false)
    expect(busy()).toEqual([null, null])
    expect(events).toEqual(['ok', 'after-close'])
  })

  it('stays open when the promise rejects, and OK can be pressed again', async () => {
    const { answers, events } = await setup()
    click(ok())
    answers[0]!.reject()
    await flush()
    expect(isOpen('a')).toBe(true)
    expect(busy()).toEqual([null, null])
    click(ok())
    answers[1]!.fulfil()
    await flush()
    expect(isOpen('a')).toBe(false)
    expect(events).toEqual(['ok', 'ok', 'after-close'])
  })

  for (const [name, way] of Object.entries(ways))
    it(`${name} does not close it while it waits, and does after a rejection`, async () => {
      const { answers, events } = await setup()
      click(ok())
      await flush()
      way()
      await flush()
      expect(isOpen('a')).toBe(true)
      expect(events).toEqual(['ok'])
      answers[0]!.reject()
      await flush()
      way()
      await flush()
      expect(isOpen('a')).toBe(false)
      expect(events).toEqual(['ok', 'cancel', 'after-close'])
    })

  it('a dialog the browser closed while it waits is shown again', async () => {
    const { events } = await setup()
    click(ok())
    dialog('a').close()
    await flush()
    expect(isOpen('a')).toBe(true)
    expect(events).toEqual(['ok'])
  })

  it('the page can close it, and a late answer does not close it when it is open again', async () => {
    const { answers } = await setup()
    click(ok())
    await pageSays('close')
    expect(isOpen('a')).toBe(false)
    await pageSays('open')
    answers[0]!.fulfil()
    await flush()
    expect(isOpen('a')).toBe(true)
    expect(busy()).toEqual([null, null])
    click(ok())
    answers[1]!.fulfil()
    await flush()
    expect(isOpen('a')).toBe(false)
  })

  it('a dialog opened again is not held by an answer that has not come', async () => {
    const { answers, events } = await setup()
    click(ok())
    await pageSays('close')
    await pageSays('open')
    expect(busy()).toEqual([null, null])
    click(ok())
    expect(events.filter((name) => name === 'ok')).toHaveLength(2)
    // The old answer ends nothing of the new wait.
    answers[0]!.reject()
    await flush()
    expect(busy()).toEqual(['true', 'true'])
    answers[1]!.fulfil()
    await flush()
    expect(isOpen('a')).toBe(false)
  })

  it('stays open after the promise when the page stopped the event', async () => {
    const { answers } = await setup()
    dialog('a').addEventListener('ispa-ok', (event) => event.preventDefault())
    click(ok())
    answers[0]!.fulfil()
    await flush()
    expect(isOpen('a')).toBe(true)
    expect(busy()).toEqual([null, null])
  })

  it('a submit OK sends its form once, only when the promise fulfils, and leaves closing to the form', async () => {
    const { answers } = await setup(`<form id="f"></form>${markup('form="f" name="intent" value="save"')}`)
    ;(ok() as HTMLButtonElement).type = 'submit'
    const sent: Array<string | null> = []
    document.getElementById('f')!.addEventListener('submit', (event) => {
      event.preventDefault()
      sent.push((event as SubmitEvent).submitter!.getAttribute('data-part'))
    })
    click(ok())
    await flush()
    expect(sent).toEqual([])
    answers[0]!.reject()
    await flush()
    expect(sent).toEqual([])
    click(ok())
    answers[1]!.fulfil()
    await flush()
    expect(sent).toEqual(['ok'])
    expect(isOpen('a')).toBe(true)
    // Closed by the page while it waits: nothing is sent.
    click(ok())
    await pageSays('close')
    answers[2]!.fulfil()
    await flush()
    expect(sent).toEqual(['ok'])
  })

  it('does not close while the server rendered OK as loading; a busy popconfirm in the body does not count', async () => {
    const html = dialogMarkup('a')
      .replace('<button type="button" data-part="ok"', '<div data-part="footer"><button type="button" data-part="ok" aria-busy="true" aria-disabled="true"')
      .replace('>OK</button>', '>OK</button></div>')
      .replace('data-part="inner"', 'data-part="ok" aria-busy="true"')
    await mount(`${opener('a')}${html}`)
    click(document.getElementById('open-a'))
    await flush()
    press()
    click(part('a', 'cancel'))
    await flush()
    expect(isOpen('a')).toBe(true)
    dialog('a').querySelector('[data-part="footer"] > [data-part="ok"]')!.removeAttribute('aria-busy')
    press()
    await flush()
    expect(isOpen('a')).toBe(false)
  })
})
