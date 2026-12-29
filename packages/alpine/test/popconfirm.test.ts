import Alpine from 'alpinejs'
import { afterEach, describe, expect, it } from 'vitest'
import { ispaPopconfirm } from '../src/popconfirm.ts'
import { flush, mount } from './alpine.ts'

Alpine.data('ispaPopconfirm', ispaPopconfirm)

afterEach(() => {
  document.body.innerHTML = ''
})

const config = (extra: Record<string, unknown> = {}) =>
  JSON.stringify({ open: false, placement: 'top', disabled: false, ...extra }).replace(/"/g, '&quot;')

const popconfirm = (n = 1, extra: Record<string, unknown> = {}, trigger = `<button type="button" id="t${n}">Delete</button>`) => `
  <div x-data="ispaPopconfirm(${config(extra)})" data-root>
    <span data-part="trigger" class="contents">${trigger}</span>
    <div data-part="panel" id="panel${n}" role="dialog" aria-labelledby="title${n}" hidden>
      <div id="title${n}" data-part="title">Delete the tag?</div>
      <button type="button" data-part="cancel">Cancel</button>
      <button type="button" data-part="ok">OK</button>
    </div>
  </div>`

const press = (el: Element, key: string, init: KeyboardEventInit = {}) =>
  el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }))
const pointerdown = (el: Element) => el.dispatchEvent(new Event('pointerdown', { bubbles: true, cancelable: true }))
const part = (host: Element, name: string, n = 1) => host.querySelector<HTMLElement>(`#panel${n} [data-part="${name}"]`)!
const panelOf = (host: Element, n = 1) => host.querySelector<HTMLElement>(`#panel${n}`)!

describe('ispaPopconfirm', () => {
  it('a click opens it with the focus on OK; Escape closes it, answers nothing and returns the focus', async () => {
    const host = await mount(popconfirm())
    const root = host.querySelector<HTMLElement>('[data-root]')!
    const trigger = host.querySelector<HTMLElement>('#t1')!
    const events: string[] = []
    root.addEventListener('confirm', () => events.push('confirm'))
    root.addEventListener('cancel', () => events.push('cancel'))
    expect(trigger.getAttribute('aria-haspopup')).toBe('dialog')
    expect(trigger.getAttribute('aria-controls')).toBe('panel1')

    trigger.click()
    await flush()
    expect(panelOf(host).hidden).toBe(false)
    expect(trigger.getAttribute('aria-expanded')).toBe('true')
    expect(document.activeElement).toBe(part(host, 'ok'))

    press(document.activeElement!, 'Escape')
    await flush()
    expect(panelOf(host).hidden).toBe(true)
    expect(document.activeElement).toBe(trigger)
    expect(events).toEqual([])
  })

  it('Cancel emits cancel and OK emits confirm; both close it and return the focus', async () => {
    const host = await mount(popconfirm())
    const root = host.querySelector<HTMLElement>('[data-root]')!
    const trigger = host.querySelector<HTMLElement>('#t1')!
    const events: string[] = []
    root.addEventListener('confirm', () => events.push('confirm'))
    root.addEventListener('cancel', () => events.push('cancel'))

    trigger.click()
    await flush()
    part(host, 'cancel').click()
    await flush()
    expect(panelOf(host).hidden).toBe(true)
    expect(document.activeElement).toBe(trigger)

    trigger.click()
    await flush()
    part(host, 'ok').click()
    await flush()
    expect(panelOf(host).hidden).toBe(true)
    expect(events).toEqual(['cancel', 'confirm'])
  })

  it('Tab stays inside the panel and a press outside closes it without an answer', async () => {
    const host = await mount(popconfirm())
    const root = host.querySelector<HTMLElement>('[data-root]')!
    const events: string[] = []
    root.addEventListener('cancel', () => events.push('cancel'))
    host.querySelector<HTMLElement>('#t1')!.click()
    await flush()
    expect(document.activeElement).toBe(part(host, 'ok'))
    press(document.activeElement!, 'Tab')
    expect(document.activeElement).toBe(part(host, 'cancel'))
    press(document.activeElement!, 'Tab')
    expect(document.activeElement).toBe(part(host, 'ok'))
    press(document.activeElement!, 'Tab', { shiftKey: true })
    expect(document.activeElement).toBe(part(host, 'cancel'))

    pointerdown(document.body)
    await flush()
    expect(panelOf(host).hidden).toBe(true)
    expect(events).toEqual([])
  })

  it('popconfirm inside a form submits only after OK', async () => {
    const host = await mount(`<form id="f">${popconfirm(1, {}, '<button type="submit" id="t1" name="intent" value="delete">Delete</button>')}</form>`)
    const form = host.querySelector<HTMLFormElement>('#f')!
    const trigger = host.querySelector<HTMLButtonElement>('#t1')!
    const submits: Array<string | undefined> = []
    form.addEventListener('submit', (e) => {
      e.preventDefault()
      submits.push((e as SubmitEvent).submitter?.id)
    })

    // The click on the submit button asks first: nothing is sent.
    trigger.click()
    await flush()
    expect(submits).toEqual([])
    expect(panelOf(host).hidden).toBe(false)

    // Escape and Cancel send nothing.
    press(document.activeElement!, 'Escape')
    await flush()
    trigger.click()
    await flush()
    part(host, 'cancel').click()
    await flush()
    expect(submits).toEqual([])
    expect(panelOf(host).hidden).toBe(true)

    // OK sends the form once, as the trigger button (its name and value travel with it).
    trigger.click()
    await flush()
    part(host, 'ok').click()
    await flush()
    expect(submits).toEqual(['t1'])
    expect(panelOf(host).hidden).toBe(true)
  })

  it('a listener that waits on a promise keeps OK busy until it settles, then closes', async () => {
    const host = await mount(popconfirm())
    const root = host.querySelector<HTMLElement>('[data-root]')!
    let release = () => {}
    root.addEventListener('confirm', (e) => (e as CustomEvent).detail.wait(new Promise<void>((resolve) => (release = resolve))))
    host.querySelector<HTMLElement>('#t1')!.click()
    await flush()
    part(host, 'ok').click()
    await flush()
    expect(part(host, 'ok').getAttribute('aria-busy')).toBe('true')
    expect(panelOf(host).hidden).toBe(false)
    release()
    await flush()
    expect(panelOf(host).hidden).toBe(true)
    expect(part(host, 'ok').hasAttribute('aria-busy')).toBe(false)
  })

  describe('on a submit button, with a listener that waits on a promise', () => {
    /** Opens the popconfirm and presses OK; the test then settles the promise. */
    async function pressOk() {
      const host = await mount(`<form id="f">${popconfirm(1, {}, '<button type="submit" id="t1">Delete</button>')}</form>`)
      const submits: Array<string | undefined> = []
      host.querySelector('#f')!.addEventListener('submit', (e) => {
        e.preventDefault()
        submits.push((e as SubmitEvent).submitter?.id)
      })
      const settle = { resolve: () => {}, reject: () => {} }
      host.querySelector('[data-root]')!.addEventListener('confirm', (e) =>
        (e as CustomEvent).detail.wait(new Promise<void>((resolve, reject) => Object.assign(settle, { resolve, reject }))),
      )
      host.querySelector<HTMLElement>('#t1')!.click()
      await flush()
      part(host, 'ok').click()
      await flush()
      return { host, submits, settle }
    }

    it('sends the form when the promise fulfils', async () => {
      const { host, submits, settle } = await pressOk()
      expect(submits).toEqual([])
      settle.resolve()
      await flush()
      expect(submits).toEqual(['t1'])
      expect(panelOf(host).hidden).toBe(true)
    })

    it('does not send the form when the promise rejects, and stays open with OK ready and focused; the next OK sends it', async () => {
      const { host, submits, settle } = await pressOk()
      settle.reject()
      await flush()
      expect(submits).toEqual([])
      expect(panelOf(host).hidden).toBe(false)
      expect(part(host, 'ok').hasAttribute('aria-busy')).toBe(false)
      expect([part(host, 'ok'), part(host, 'cancel')].map((el) => el.hasAttribute('disabled'))).toEqual([false, false])
      expect(document.activeElement).toBe(part(host, 'ok'))
      part(host, 'ok').click()
      await flush()
      expect(part(host, 'ok').getAttribute('aria-busy')).toBe('true')
      settle.resolve()
      await flush()
      expect(submits).toEqual(['t1'])
      expect(panelOf(host).hidden).toBe(true)
    })

    it('does not send the form when the panel was dismissed while it waited', async () => {
      const { host, submits, settle } = await pressOk()
      press(document.body, 'Escape')
      await flush()
      expect(panelOf(host).hidden).toBe(true)
      settle.resolve()
      await flush()
      expect(submits).toEqual([])
    })

    it.each(['resolve', 'reject'] as const)('leaves a panel that was dismissed and opened again open and its focus in place, and does not send the form (%s)', async (how) => {
      const { host, submits, settle } = await pressOk()
      press(document.body, 'Escape')
      await flush()
      host.querySelector<HTMLElement>('#t1')!.click()
      await flush()
      host.querySelector<HTMLElement>('#t1')!.focus()
      settle[how]()
      await flush()
      expect(submits).toEqual([])
      expect(panelOf(host).hidden).toBe(false)
      expect(document.activeElement).toBe(host.querySelector('#t1'))
      expect(part(host, 'ok').hasAttribute('disabled')).toBe(false)
    })
  })

  it.each(['resolve', 'reject'] as const)('a panel that was dismissed while busy and opened again is ready, and its own wait outlasts the late answer (%s)', async (how) => {
    const host = await mount(popconfirm())
    const settle: Array<{ resolve: () => void; reject: () => void }> = []
    host.querySelector('[data-root]')!.addEventListener('confirm', (e) =>
      (e as CustomEvent).detail.wait(new Promise<void>((resolve, reject) => settle.push({ resolve, reject }))),
    )
    const trigger = host.querySelector<HTMLElement>('#t1')!
    trigger.click()
    await flush()
    part(host, 'ok').click()
    await flush()
    press(document.body, 'Escape')
    await flush()
    trigger.click()
    await flush()
    // The new panel does not inherit the busy state of the one before it.
    expect([part(host, 'ok'), part(host, 'cancel')].map((el) => el.hasAttribute('disabled'))).toEqual([false, false])
    expect(document.activeElement).toBe(part(host, 'ok'))
    part(host, 'ok').click()
    await flush()
    expect(settle.length).toBe(2)
    settle[0]![how]()
    await flush()
    expect(panelOf(host).hidden).toBe(false)
    expect(part(host, 'ok').getAttribute('aria-busy')).toBe('true')
    settle[1]!.resolve()
    await flush()
    expect(panelOf(host).hidden).toBe(true)
  })

  it('a destructive popconfirm starts on Cancel, and goes back to Cancel after a rejection', async () => {
    const host = await mount(popconfirm(1, { danger: true }))
    let reject = () => {}
    host.querySelector('[data-root]')!.addEventListener('confirm', (e) => (e as CustomEvent).detail.wait(new Promise<void>((_, no) => (reject = no))))
    host.querySelector<HTMLElement>('#t1')!.click()
    await flush()
    expect(document.activeElement).toBe(part(host, 'cancel'))
    part(host, 'ok').click()
    await flush()
    reject()
    await flush()
    expect(panelOf(host).hidden).toBe(false)
    expect(document.activeElement).toBe(part(host, 'cancel'))
  })

  it('a disabled popconfirm opens nothing', async () => {
    const host = await mount(popconfirm(1, { disabled: true }))
    host.querySelector<HTMLElement>('#t1')!.click()
    await flush()
    expect(panelOf(host).hidden).toBe(true)
  })

  it('two instances have distinct ids on aria-controls', async () => {
    const host = await mount(popconfirm(1) + popconfirm(2))
    expect(host.querySelector('#t1')!.getAttribute('aria-controls')).toBe('panel1')
    expect(host.querySelector('#t2')!.getAttribute('aria-controls')).toBe('panel2')
  })

  it('Escape closes only the topmost layer when two are open', async () => {
    const host = await mount(popconfirm(1) + popconfirm(2))
    host.querySelector<HTMLElement>('#t1')!.click()
    await flush()
    host.querySelector<HTMLElement>('#t2')!.click()
    await flush()
    press(document.body, 'Escape')
    await flush()
    expect(panelOf(host, 2).hidden).toBe(true)
    expect(panelOf(host, 1).hidden).toBe(false)
    press(document.body, 'Escape')
    await flush()
    expect(panelOf(host, 1).hidden).toBe(true)
  })
})
