import { afterEach, describe, expect, it, vi } from 'vitest'
import { watchDocumentHidden } from '../src/visibility.ts'

const setHidden = (hidden: boolean) => {
  Object.defineProperty(document, 'hidden', { value: hidden, configurable: true })
  document.dispatchEvent(new Event('visibilitychange'))
}
afterEach(() => setHidden(false))

describe('watchDocumentHidden', () => {
  it('reports the state at once and on each change', () => {
    const on = vi.fn()
    const stop = watchDocumentHidden(on)
    expect(on).toHaveBeenLastCalledWith(false)
    setHidden(true)
    expect(on).toHaveBeenLastCalledWith(true)
    setHidden(false)
    expect(on).toHaveBeenLastCalledWith(false)
    stop()
  })

  it('stops reporting after the cleanup', () => {
    const on = vi.fn()
    watchDocumentHidden(on)()
    on.mockClear()
    setHidden(true)
    expect(on).not.toHaveBeenCalled()
  })
})
