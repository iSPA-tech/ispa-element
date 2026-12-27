import { afterEach, describe, expect, it } from 'vitest'
import { keepFocus, ownPanel } from '../src/keep-focus.ts'
import { releaseFocus } from '../src/scroll.ts'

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

describe('keepFocus when the opener cannot take the focus', () => {
  const frame = () => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve)))
  /** The opener is in an area of the page. The dialog is open. */
  function area() {
    document.body.innerHTML = '<button id="other"></button><section id="area"><div id="content"><button id="opener"></button></div></section><dialog id="a"><button id="in-a"></button></dialog>'
    const get = (id: string) => document.getElementById(id) as HTMLButtonElement
    get('opener').focus()
    const giveBack = keepFocus(get('a'))
    get('a').setAttribute('open', '')
    get('in-a').focus()
    return { get, close: () => (get('a').removeAttribute('open'), giveBack()) }
  }

  for (const order of ['before', 'after'] as const) {
    it(`inert ${order} the dialog closes: the focus waits on what is around the area, and goes to the opener when it is back`, async () => {
      const { get, close } = area()
      const start = () => get('content').setAttribute('inert', '')
      if (order === 'before') start()
      close()
      if (order === 'after') start()
      await frame()
      expect(focused()).toBe('area')
      get('content').removeAttribute('inert')
      await frame()
      expect(focused()).toBe('opener')
      expect(get('area').hasAttribute('tabindex')).toBe(false)
    })

    it(`disabled ${order} the dialog closes: the same`, async () => {
      const { get, close } = area()
      if (order === 'before') get('opener').disabled = true
      close()
      if (order === 'after') get('opener').disabled = true
      await frame()
      expect(focused()).toBe('content')
      get('opener').disabled = false
      await frame()
      expect(focused()).toBe('opener')
    })
  }

  it('leaves a person alone who has moved on, and takes back what it added', async () => {
    const { get, close } = area()
    get('opener').disabled = true
    close()
    await frame()
    get('other').focus()
    expect(get('content').hasAttribute('tabindex')).toBe(false)
    get('opener').disabled = false
    await frame()
    expect(focused()).toBe('other')
  })

  it('an opener that is gone leaves the focus on the nearest element around it that is still there', () => {
    const { get, close } = area()
    get('content').remove()
    close()
    expect(focused()).toBe('area')
  })

  it('moves outwards when the place where it waits is taken away', async () => {
    const { get, close } = area()
    get('opener').disabled = true
    close()
    expect(focused()).toBe('content')
    get('content').remove()
    await frame()
    expect(focused()).toBe('area')
  })

  it('stops watching the opener after a frame: what the page disables later is not its business', async () => {
    const { get, close } = area()
    close()
    await frame()
    get('opener').disabled = true
    await frame()
    expect(get('content').hasAttribute('tabindex')).toBe(false)
  })
})

describe('keepFocus under a dialog that stays open', () => {
  it('leaves the page alone when the opener of the lower dialog is loading', () => {
    document.body.innerHTML = '<main><section id="area"><button id="opener"></button></section></main><dialog id="a"><button id="in-a"></button></dialog><dialog id="b"><button id="in-b"></button></dialog>'
    const get = (id: string) => document.getElementById(id) as HTMLButtonElement
    get('opener').focus()
    const closeA = keepFocus(get('a'))
    get('a').setAttribute('open', '')
    get('in-a').focus()
    keepFocus(get('b'))
    get('b').setAttribute('open', '')
    get('in-b').focus()
    get('opener').disabled = true
    get('a').removeAttribute('open')
    closeA()
    expect(focused()).toBe('in-b')
    expect(document.querySelectorAll('[tabindex]')).toHaveLength(0)
  })

  it('a dialog that opened twice before it closed does not fail', () => {
    const { get } = page()
    get('page').focus()
    const [first, second] = [keepFocus(get('a')), keepFocus(get('a'))]
    first()
    expect(() => second()).not.toThrow()
  })
})

describe('keepFocus for a dialog that has no opener of its own, or lost it', () => {
  it('opened by code with the focus nowhere: the opener of the dialog under it gets the focus', () => {
    const { get, open } = page()
    get('page').focus()
    const closeA = open('a', 'in-a')
    get('in-a').blur()
    const closeB = open('b', 'in-b')
    closeA()
    closeB()
    expect(focused()).toBe('page')
  })

  it('its opener was taken out of the dialog under it: the opener of that one gets the focus', () => {
    const { get, open } = page()
    get('page').focus()
    const closeA = open('a', 'in-a')
    const closeB = open('b', 'in-b')
    get('in-a').remove()
    closeA()
    closeB()
    expect(focused()).toBe('page')
  })

  it('the dialog under it closed a moment before this one was seen to open', () => {
    const { get, open } = page()
    get('page').focus()
    const closeA = open('a', 'in-a')
    const opener = get('in-a')
    closeA()
    const closeB = keepFocus(get('b'), opener)
    get('b').setAttribute('open', '')
    get('in-b').focus()
    get('b').removeAttribute('open')
    closeB()
    expect(focused()).toBe('page')
  })

  it('a dialog that closed a while ago has no say any more', async () => {
    const { get, open } = page()
    get('page').focus()
    open('a', 'in-a')()
    await new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve)))
    get('page').blur()
    open('b', 'in-b')()
    expect(focused()).not.toBe('page')
  })

  it('waits beside the opener of the page, not beside a dialog that has closed', () => {
    document.body.innerHTML = '<main><section id="area"><button id="page"></button></section><dialog id="a"><button id="in-a"></button></dialog><dialog id="b"><button id="in-b"></button></dialog></main>'
    const get = (id: string) => document.getElementById(id) as HTMLButtonElement
    get('page').focus()
    const closers = [['a', 'in-a'], ['b', 'in-b']].map(([id, first]) => {
      const giveBack = keepFocus(get(id!))
      get(id!).setAttribute('open', '')
      get(first!).focus()
      return () => (get(id!).removeAttribute('open'), giveBack())
    })
    get('page').disabled = true
    for (const close of closers) close()
    expect(focused()).toBe('area')
  })
})

describe('releaseFocus', () => {
  const frame = () => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve)))
  function bar() {
    document.body.innerHTML = '<main id="main"><section id="area"><button id="page"></button></section><div id="bar"><button id="in-bar"></button></div></main>'
    const get = (id: string) => document.getElementById(id) as HTMLButtonElement
    get('in-bar').focus()
    return { get, close: () => (releaseFocus(get('bar'), get('page') ?? gone), void (get('bar').hidden = true)), page: get('page') }
  }
  let gone: HTMLElement | null = null

  it('gives the focus back to where it came from', () => {
    const { close } = bar()
    close()
    expect(focused()).toBe('page')
  })

  it('that control is disabled: the focus waits beside it, and is on it when it is back', async () => {
    const { get, close } = bar()
    get('page').disabled = true
    close()
    await frame()
    expect(focused()).toBe('area')
    get('page').disabled = false
    await frame()
    expect(focused()).toBe('page')
    expect(get('area').hasAttribute('tabindex')).toBe(false)
  })

  it('that control is disabled in the same update, a moment later: the same', async () => {
    const { get, close } = bar()
    close()
    get('page').disabled = true
    await frame()
    expect(focused()).toBe('area')
  })

  it('that control was in a menu that has closed: the focus goes to the button of the menu', () => {
    const { get, close } = bar()
    gone = document.createElement('button')
    const panel = document.createElement('div')
    panel.append(gone)
    ownPanel(panel, get('page'))
    get('page').id = 'trigger'
    close()
    expect(focused()).toBe('trigger')
    gone = null
  })

  it('that control is gone: the main part of the page takes the focus', () => {
    const { close, page } = bar()
    gone = page
    page.remove()
    close()
    expect(focused()).toBe('main')
    gone = null
  })
})
