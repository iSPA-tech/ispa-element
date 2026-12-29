import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { invoker, keepFocus, modalDialog } from '../src/index.ts'

// jsdom has no top layer and no inert page: that the attribute keeps the focus out is in packages/gate/src/modal-inert.spec.ts. Here is which dialog has it, and when.
const proto = HTMLDialogElement.prototype
beforeEach(() => {
  document.body.innerHTML = '<button id="page"></button><dialog id="a"><button id="in-a"></button></dialog><dialog id="b"><button id="in-b"></button></dialog><dialog id="c"><button id="in-c"></button></dialog>'
  proto.showModal = function () {
    this.setAttribute('open', '')
  }
  proto.close = function () {
    this.removeAttribute('open')
    this.dispatchEvent(new Event('close'))
  }
})
const get = (id: string) => document.getElementById(id) as HTMLDialogElement
/** The observers have been told. */
const told = () => new Promise((resolve) => setTimeout(resolve))
const inert = () => [...document.querySelectorAll('dialog[inert]')].map((el) => el.id).join('')
const open = (id: string) => {
  const giveBack = keepFocus(get(id))
  get(id).showModal()
  return () => (get(id).close(), giveBack())
}

describe('the dialogs under the one on top', () => {
  it('are inert, and what is set is taken away again', async () => {
    const closeA = open('a')
    const closeB = open('b')
    const closeC = open('c')
    await told()
    expect(inert()).toBe('ab')
    closeB()
    await told()
    expect(inert()).toBe('a')
    closeC()
    expect(inert()).toBe('')
    closeA()
    expect(inert()).toBe('')
  })

  it('an attribute of the page stays, with its value', async () => {
    get('a').setAttribute('inert', 'mine')
    const closeA = open('a')
    const closeB = open('b')
    await told()
    closeB()
    closeA()
    expect(get('a').getAttribute('inert')).toBe('mine')
  })

  it('a dialog that a script takes off the page leaves the one under it free', async () => {
    open('a')
    open('b')
    await told()
    get('b').remove()
    await told()
    expect(inert()).toBe('')
  })

  it('a dialog that was closed by the browser and is shown again lies on top', async () => {
    const closeA = open('a')
    const closeB = open('b')
    await told()
    get('a').close()
    get('a').showModal()
    await told()
    expect(inert()).toBe('b')
    closeA()
    expect(inert()).toBe('')
    closeB()
  })

  it('one that is about to close frees the one under it before it closes', async () => {
    const closeA = open('a')
    const closeB = open('b')
    await told()
    get('b').dispatchEvent(Object.assign(new Event('beforetoggle'), { newState: 'closed' }))
    expect(inert()).toBe('')
    closeB()
    closeA()
  })

  it('two that opened in one task and are registered the other way round: the later one is on top', async () => {
    const closeA = open('a')
    get('b').showModal()
    get('c').showModal()
    await told()
    const giveBack = [keepFocus(get('c')), keepFocus(get('b'))]
    expect(inert()).toBe('ab')
    for (const id of ['b', 'c']) get(id).close()
    for (const give of giveBack) give()
    closeA()
    expect(inert()).toBe('')
  })

  it('a dialog of the core that the page keeps open after the browser closed it is the one that can be used', async () => {
    const states = { a: true, b: true }
    const controls = (['a', 'b'] as const).map((id) => {
      const control = modalDialog({ open: () => states[id], keyboard: () => true, maskClosable: () => true, requestClose: vi.fn(), changed: () => {}, settled: (fn) => fn() })
      control.setDialog(get(id))
      return control
    })
    await told()
    expect(inert()).toBe('a')
    get('a').close()
    await told()
    expect(get('a').open).toBe(true)
    expect(inert()).toBe('b')
    for (const control of controls) control.destroy()
    expect(inert()).toBe('')
  })
})

it('a dialog in the markup of the one under it can take the focus back, although what is around it is inert', async () => {
  get('in-a').after(get('b'))
  get('page').focus()
  open('a')
  open('b')
  get('in-b').focus()
  const closeC = open('c')
  await told()
  expect(inert()).toBe('ab')
  get('in-c').focus()
  closeC()
  expect(inert()).toBe('a')
  expect(document.activeElement).toBe(get('in-b'))
})

describe('the control that opens a dialog', () => {
  const click = (id: string) => document.getElementById(id)!.dispatchEvent(new MouseEvent('click', { bubbles: true }))
  const field = () => {
    const input = document.createElement('input')
    document.body.append(input)
    input.focus()
    return input
  }

  it('is the button that was pressed when nothing has the focus', () => {
    click('page')
    expect(invoker()).toBe(get('page'))
  })
  it('is the button that was pressed when only something around it has the focus', () => {
    get('a').tabIndex = -1
    get('a').setAttribute('open', '')
    click('in-a')
    get('a').focus()
    expect(document.activeElement).toBe(get('a'))
    expect(invoker()).toBe(get('in-a'))
  })
  it('is what has the focus otherwise', () => {
    const input = field()
    click('page')
    expect(invoker()).toBe(input)
  })
  it('is nothing after a press beside every control, or once the focus has moved on', () => {
    click('page')
    document.body.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    expect(invoker()).toBe(null)
    click('page')
    field().blur()
    expect(invoker()).toBe(null)
  })
  it('is still known when the dialog has taken the focus already', () => {
    click('page')
    get('a').setAttribute('open', '')
    get('in-a').focus()
    expect(invoker(get('a'))).toBe(get('page'))
  })
  it('has no say in a dialog that opens later by itself', () => {
    click('page')
    open('a')()
    get('page').blur()
    expect(invoker()).toBe(null)
  })
})

afterEach(() => void vi.restoreAllMocks())
