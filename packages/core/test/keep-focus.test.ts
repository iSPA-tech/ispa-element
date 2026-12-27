import { afterEach, describe, expect, it } from 'vitest'
import { keepFocus } from '../src/keep-focus.ts'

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
