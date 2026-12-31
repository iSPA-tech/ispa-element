// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { labelText, routeLinks } from '../src/index.ts'

describe('routeLinks', () => {
  const navigate = vi.fn()
  let stop: () => void
  beforeEach(() => {
    history.replaceState(null, '', '/app/list?page=2')
    const follow = routeLinks(navigate, { base: '/app/' })
    document.body.addEventListener('click', follow)
    stop = () => document.body.removeEventListener('click', follow)
    navigate.mockClear()
  })
  afterEach(() => stop())
  /** Whether the browser would follow the link. */
  const click = (link: string, init: MouseEventInit = {}) => {
    document.body.innerHTML = link
    const event = new MouseEvent('click', { bubbles: true, cancelable: true, ...init })
    document.querySelector('a')!.firstElementChild!.dispatchEvent(event)
    const goes = !event.defaultPrevented
    event.preventDefault()
    return goes
  }

  it('leaves `#`, the top of the page, to the browser', () => {
    expect(click('<a href="#"><b>Top</b></a>')).toBe(true)
    expect(navigate).not.toHaveBeenCalled()
  })

  it('gives a plain click to the router, without the folder', () => {
    expect(click('<a href="/app/books/4?tab=loans#due"><b>Book</b></a>')).toBe(false)
    expect(click('<a href="/app/"><b>Home</b></a>')).toBe(false)
    expect(click('<a href="/app"><b>Home</b></a>')).toBe(false)
    expect(navigate.mock.calls).toEqual([['/books/4?tab=loans#due'], ['/'], ['/']])
  })
  it('leaves the browser what is not a move inside the application', () => {
    const plain = '<a href="/app/books"><b>Books</b></a>'
    for (const init of [{ ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { altKey: true }, { button: 1 }]) expect(click(plain, init), JSON.stringify(init)).toBe(true)
    for (const link of ['<a><b>x</b></a>', '<a href="/app/x" target="_blank"><b>x</b></a>', '<a href="/app/x.csv" download><b>x</b></a>', '<a href="https://example.com/app/"><b>x</b></a>', '<a href="mailto:a@example.com"><b>x</b></a>', '<a href="/application"><b>x</b></a>', '<a href="/app/list?page=2#end"><b>x</b></a>'])
      expect(click(link), link).toBe(true)
    expect(navigate).not.toHaveBeenCalled()
  })
  it('leaves a link alone that was handled already', () => {
    document.body.innerHTML = '<a href="/app/x"><b>x</b></a>'
    document.querySelector('a')!.addEventListener('click', (event) => event.preventDefault())
    document.querySelector('b')!.click()
    expect(navigate).not.toHaveBeenCalled()
  })
})

describe('labelText', () => {
  it('reads the words of the labels, not their marks, and not a label around the control', () => {
    document.body.innerHTML = '<label for="a"><span aria-hidden="true">*</span> Coach </label><input id="a"><label>City <input id="b" value="x"></label><input id="c">'
    const of = (id: string) => labelText(document.getElementById(id) as HTMLInputElement)
    expect([of('a'), of('b'), of('c'), labelText(null)]).toEqual(['Coach', undefined, undefined, undefined])
  })
})
