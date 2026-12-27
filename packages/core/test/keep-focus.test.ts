import { afterEach, describe, expect, it } from 'vitest'
import { keepFocus, ownPanel } from '../src/keep-focus.ts'

// jsdom has no top layer and no inert page: what a browser refuses is in packages/gate/src/stacked-modal.spec.ts.
afterEach(() => void (document.body.innerHTML = ''))

function page() {
  document.body.innerHTML = '<button id="page"></button><button id="other"></button><dialog id="a"><button id="in-a"></button></dialog><dialog id="b"><button id="in-b"></button></dialog>'
  const get = (id: string) => document.getElementById(id)!
  const open = (id: string, first: string) => {
    const giveBack = keepFocus(get(id))
    get(id).setAttribute('open', '')
    get(first).focus()
    return (onlyIfLost?: boolean) => {
      get(id).removeAttribute('open')
      giveBack(onlyIfLost)
    }
  }
  return { get, open }
}
const focused = () => document.activeElement!.id

describe('keepFocus', () => {
  it('gives the focus back to what had it, once', () => {
    const { get, open } = page()
    get('page').focus()
    const close = open('a', 'in-a')
    close()
    expect(focused()).toBe('page')
    get('other').focus()
    close()
    expect(focused()).toBe('other')
  })

  it('a dialog that closes after the one it was opened from gives the focus back to the opener of that one', () => {
    const { get, open } = page()
    get('page').focus()
    const closeA = open('a', 'in-a')
    const closeB = open('b', 'in-b')
    closeA()
    get('in-b').focus()
    closeB()
    expect(focused()).toBe('page')
  })

  it('a dialog on top gives it back to the control in the one below', () => {
    const { get, open } = page()
    get('page').focus()
    open('a', 'in-a')
    open('b', 'in-b')()
    expect(focused()).toBe('in-a')
  })

  it('leaves the focus where the page put it when asked to, and takes it from a dialog that has closed', () => {
    const { get, open } = page()
    get('page').focus()
    const first = open('a', 'in-a')
    get('other').focus()
    first(true)
    expect(focused()).toBe('other')
    get('page').focus()
    open('a', 'in-a')(true)
    expect(focused()).toBe('page')
  })

  it('does nothing for an opener that has left the page', () => {
    const { get, open } = page()
    get('page').focus()
    const close = open('a', 'in-a')
    get('page').remove()
    expect(() => close()).not.toThrow()
  })
})

describe('keepFocus with panels that have closed (ownPanel)', () => {
  /** A menu with a trigger, and a panel around `item`, as an adapter draws it in the body. */
  function menu(item = 'item', trigger = 'page') {
    const { get, open } = page()
    const panel = document.createElement('div')
    panel.innerHTML = `<button id="${item}"></button>`
    document.body.append(panel)
    ownPanel(panel, get(trigger))
    return { get, open, panel }
  }

  it('an item of a panel that closes under the dialog hands the focus on to the trigger', () => {
    const { get, open, panel } = menu()
    get('item').focus()
    const close = open('a', 'in-a')
    panel.remove()
    close()
    expect(focused()).toBe('page')
  })

  it('so does an item that was removed, with the focus on it, before the dialog opened', () => {
    const { get, open, panel } = menu()
    get('item').focus()
    panel.remove()
    open('a', 'in-a')()
    expect(focused()).toBe('page')
  })

  it('an item of a panel that is still open gets the focus itself', () => {
    const { get, open } = menu()
    get('item').focus()
    open('a', 'in-a')()
    expect(focused()).toBe('item')
  })

  it('walks from a panel in a panel to the first trigger that is there', () => {
    const { get, open, panel } = menu()
    const inner = document.createElement('div')
    inner.innerHTML = '<button id="deep"></button>'
    document.body.append(inner)
    ownPanel(inner, get('item'))
    get('deep').focus()
    const close = open('a', 'in-a')
    inner.remove()
    panel.remove()
    close()
    expect(focused()).toBe('page')
  })

  it('a dialog under the one from the menu that closes first passes its own opener on', () => {
    const { get, open } = page()
    get('page').focus()
    const closeA = open('a', 'in-a')
    const panel = document.createElement('div')
    panel.innerHTML = '<button id="item"></button>'
    get('a').append(panel)
    ownPanel(panel, get('in-a'))
    get('item').focus()
    panel.remove()
    const closeB = open('b', 'in-b')
    closeA()
    get('in-b').focus()
    closeB()
    expect(focused()).toBe('page')
  })
})
