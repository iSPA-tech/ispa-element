import { afterEach, describe, expect, it, vi } from 'vitest'
import { onRestored } from '../src/index.ts'

/** The page is still loading in `state`; `pageshow` ends that. */
const loading = (state: DocumentReadyState) => Object.defineProperty(document, 'readyState', { configurable: true, get: () => state })
const show = () => window.dispatchEvent(new Event('pageshow'))
const wait = () => new Promise((resolve) => setTimeout(resolve, 40))
afterEach(() => {
  Reflect.deleteProperty(document, 'readyState')
  document.body.innerHTML = ''
})
const field = () => document.body.appendChild(document.createElement('input'))

describe('onRestored', () => {
  it('runs after the document is parsed and after the page is shown, and then no more', async () => {
    loading('loading')
    const take = vi.fn()
    onRestored(field(), take)
    await wait()
    expect(take).not.toHaveBeenCalled()
    document.dispatchEvent(new Event('DOMContentLoaded'))
    await wait()
    expect(take).toHaveBeenCalledTimes(1)
    show()
    // The browser puts the values back in the same moment: they are there after the event.
    expect(take).toHaveBeenCalledTimes(1)
    await wait()
    expect(take).toHaveBeenCalledTimes(2)
    show()
    await wait()
    expect(take).toHaveBeenCalledTimes(2)
  })

  it('does nothing for what starts on a page that is loaded', async () => {
    const take = vi.fn()
    onRestored(field(), take)
    show()
    await wait()
    expect(take).not.toHaveBeenCalled()
  })

  it('does nothing once it was stopped, also between the event and the call', async () => {
    loading('interactive')
    const take = vi.fn()
    const stop = onRestored(field(), take)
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
    input.dispatchEvent(new Event('input', { bubbles: true }))
    show()
    await wait()
    expect(take).toHaveBeenCalled()
  })
})
