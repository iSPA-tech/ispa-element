import { beforeEach, describe, expect, it, vi } from 'vitest'
import '../src/index.ts'

const tick = () => new Promise((resolve) => setTimeout(resolve, 0))
const press = (el: Element, up: Element = el) => {
  el.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
  up.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
}
const markup = (closedby = '') => `
  <button type="button" id="open" commandfor="d" command="show-modal">Open</button>
  <ispa-dialog>
    <dialog id="d" class="ispa-modal" ${closedby}>
      <div class="ispa-modal__wrap"><div class="ispa-modal__layout"><div class="ispa-modal__panel">
        <button type="button" id="cancel" commandfor="d" command="request-close">Cancel</button>
        <button type="button" id="ok" commandfor="d" command="close" value="yes">OK</button>
      </div></div></div>
    </dialog>
  </ispa-dialog>`
const get = <T extends HTMLElement>(id: string) => document.getElementById(id) as T

beforeEach(async () => {
  document.body.innerHTML = ''
  await tick()
})

describe('buttons with commandfor, in a browser that does not know them', () => {
  it('open, close and ask to close a dialog', () => {
    document.body.innerHTML = markup()
    const dialog = get<HTMLDialogElement>('d')
    get('open').click()
    expect(dialog.open).toBe(true)
    get('ok').click()
    expect(dialog.open).toBe(false)
    expect(dialog.returnValue).toBe('yes')

    get('open').click()
    const refuse = (event: Event) => event.preventDefault()
    dialog.addEventListener('cancel', refuse)
    get('cancel').click()
    expect(dialog.open).toBe(true)
    dialog.removeEventListener('cancel', refuse)
    get('cancel').click()
    expect(dialog.open).toBe(false)
  })

  it('leave alone a press that the page took, a disabled button and a target that is not there', () => {
    document.body.innerHTML = markup() + '<button type="button" id="lost" commandfor="nowhere" command="show-modal">Lost</button>'
    const button = get<HTMLButtonElement>('open')
    button.addEventListener('click', (event) => event.preventDefault(), { once: true })
    button.click()
    expect(get<HTMLDialogElement>('d').open).toBe(false)
    button.disabled = true
    button.click()
    get('lost').click()
    expect(get<HTMLDialogElement>('d').open).toBe(false)
  })

  it('open and close a popover', () => {
    document.body.innerHTML = '<button type="button" id="b" commandfor="p" command="toggle-popover">Menu</button><div id="p" popover>Menu</div>'
    get('b').click()
    expect(get('p').matches(':popover-open')).toBe(true)
    get('b').click()
    expect(get('p').matches(':popover-open')).toBe(false)
  })
})

describe('<ispa-dialog>', () => {
  it('closes on a press on the dark area, and not on the panel', () => {
    document.body.innerHTML = markup()
    const dialog = get<HTMLDialogElement>('d')
    dialog.showModal()
    press(dialog.querySelector('.ispa-modal__panel')!)
    expect(dialog.open).toBe(true)
    // A drag over text that ends outside the panel, and one that starts there.
    press(dialog.querySelector('.ispa-modal__panel')!, dialog)
    expect(dialog.open).toBe(true)
    press(dialog.querySelector('.ispa-modal__layout')!)
    expect(dialog.open).toBe(false)
  })

  it('asks first: the page can refuse in the cancel event', () => {
    document.body.innerHTML = markup()
    const dialog = get<HTMLDialogElement>('d')
    const onCancel = vi.fn((event: Event) => event.preventDefault())
    dialog.addEventListener('cancel', onCancel)
    dialog.showModal()
    press(dialog)
    expect(onCancel).toHaveBeenCalledOnce()
    expect(dialog.open).toBe(true)
  })

  it('keeps the dark area quiet with closedby="closerequest" and closedby="none"', () => {
    for (const closedby of ['closerequest', 'none']) {
      document.body.innerHTML = markup(`closedby="${closedby}"`)
      const dialog = get<HTMLDialogElement>('d')
      dialog.showModal()
      press(dialog)
      expect(dialog.open, closedby).toBe(true)
    }
  })

  it('takes the Escape key with closedby="none" only', async () => {
    for (const [closedby, taken] of [['closedby="none"', true], ['', false]] as const) {
      document.body.innerHTML = markup(closedby)
      const dialog = get<HTMLDialogElement>('d')
      dialog.showModal()
      await tick()
      const key = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
      dialog.dispatchEvent(key)
      expect(key.defaultPrevented, closedby).toBe(taken)
    }
  })

  it('stops the page behind from scrolling while it is open, also when it is taken off the page', async () => {
    document.body.innerHTML = markup()
    const dialog = get<HTMLDialogElement>('d')
    const locked = () => document.body.style.overflow === 'hidden' || document.documentElement.style.overflow === 'hidden'
    expect(locked()).toBe(false)
    dialog.showModal()
    await tick()
    expect(locked()).toBe(true)
    dialog.close()
    await tick()
    expect(locked()).toBe(false)
    dialog.showModal()
    await tick()
    document.body.innerHTML = ''
    await tick()
    expect(locked()).toBe(false)
  })

  it('leaves a press in a dialog inside this one to that dialog', () => {
    document.body.innerHTML = '<ispa-dialog><dialog id="outer"><ispa-dialog><dialog id="inner"></dialog></ispa-dialog></dialog></ispa-dialog>'
    const [outer, inner] = [get<HTMLDialogElement>('outer'), get<HTMLDialogElement>('inner')]
    outer.showModal()
    inner.showModal()
    press(inner)
    expect([outer.open, inner.open]).toEqual([true, false])
  })

  it('works when its content arrives after the tag', async () => {
    const el = document.createElement('ispa-dialog')
    document.body.append(el)
    el.innerHTML = '<dialog id="late"></dialog>'
    const dialog = get<HTMLDialogElement>('late')
    dialog.showModal()
    await tick()
    press(dialog)
    expect(dialog.open).toBe(false)
  })
})
