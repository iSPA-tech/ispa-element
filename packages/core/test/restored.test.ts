import { afterEach, describe, expect, it, vi } from 'vitest'
import { onRestored } from '../src/index.ts'

/** The page is still loading in `state`; `pageshow` ends that. */
const loading = (state: DocumentReadyState) => Object.defineProperty(document, 'readyState', { configurable: true, get: () => state })
const show = () => window.dispatchEvent(new Event('pageshow'))
const wait = () => new Promise((resolve) => setTimeout(resolve, 40))
afterEach(() => {
  vi.restoreAllMocks()
  Reflect.deleteProperty(document, 'readyState')
  document.body.innerHTML = ''
})
const field = () => document.body.appendChild(document.createElement('input'))
const opened = (type: string) => vi.spyOn(performance, 'getEntriesByType').mockReturnValue([{ type, loadEventEnd: 0 } as never])

describe('onRestored', () => {
  it('runs after the document is parsed and after the page is shown, and then no more', async () => {
    loading('loading')
    const take = vi.fn()
    const input = field()
    onRestored(input, take)
    input.value = 'one'
    await wait()
    expect(take).not.toHaveBeenCalled()
    document.dispatchEvent(new Event('DOMContentLoaded'))
    await wait()
    expect(take).toHaveBeenCalledTimes(1)
    input.value = 'two'
    show()
    // The browser puts the values back in the same moment: they are there after the event.
    expect(take).toHaveBeenCalledTimes(1)
    await wait()
    expect(take).toHaveBeenCalledTimes(2)
    input.value = 'three'
    show()
    await wait()
    expect(take).toHaveBeenCalledTimes(2)
  })

  it('does nothing for what starts on a page that is loaded', async () => {
    const take = vi.fn()
    const input = field()
    onRestored(input, take)
    input.value = 'new'
    show()
    await wait()
    expect(take).not.toHaveBeenCalled()
    // Except at once for a component that asks: a page can be loaded before its scripts take the HTML over.
    onRestored(input, take, true)
    show()
    await wait()
    expect(take).toHaveBeenCalledTimes(1)
  })

  it('does nothing once it was stopped, also between the event and the call', async () => {
    loading('interactive')
    const take = vi.fn()
    const input = field()
    const stop = onRestored(input, take)
    input.value = 'new'
    show()
    stop()
    await wait()
    expect(take).not.toHaveBeenCalled()
  })

  it('goes on after an event that a script made: only a person takes the field over', async () => {
    loading('interactive')
    const take = vi.fn()
    const input = field()
    onRestored(input, take)
    input.value = 'new'
    input.dispatchEvent(new Event('input', { bubbles: true }))
    show()
    await wait()
    expect(take).toHaveBeenCalled()
  })

  it('does nothing on a page that is opened in the ordinary way', async () => {
    loading('interactive')
    opened('navigate')
    const take = vi.fn()
    const input = field()
    onRestored(input, take, true)
    input.value = 'new'
    show()
    await wait()
    expect(take).not.toHaveBeenCalled()
  })

  it.each(['back_forward', 'reload'])('gives only the controls whose value changed (%s)', async (type) => {
    loading('interactive')
    opened(type)
    document.body.innerHTML = `<div><input id="same" value="a"><input id="text"><input id="box" type="checkbox"><textarea id="lines">one</textarea>
      <select id="late"></select><input id="limit" type="range" max="100" value="500"><select id="list"><option>a<option>b</select><input id="page"></div>`
    const take = vi.fn()
    const el = (id: string) => document.getElementById(id) as HTMLInputElement
    const { note } = onRestored(document.querySelector('div')!, take)
    // Options, a limit and a control that come late, and a value of the page.
    el('late').innerHTML = '<option>a<option selected>b'
    el('limit').max = '1000'
    document.querySelector('div')!.append(Object.assign(document.createElement('input'), { id: 'new', type: 'checkbox', checked: true }))
    el('page').value = 'of the page'
    note()
    show()
    await wait()
    expect(take).not.toHaveBeenCalled()
    loading('interactive')
    onRestored(document.querySelector('div')!, take)
    el('text').value = 'new'
    el('box').checked = true
    el('list').value = 'b'
    el('late').innerHTML = '<option>c'
    show()
    await wait()
    expect(take).toHaveBeenCalledTimes(1)
    expect(take.mock.calls[0]![0].map((one: Element) => one.id)).toEqual(['text', 'box', 'list'])
  })
})
