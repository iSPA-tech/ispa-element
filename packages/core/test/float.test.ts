import { afterEach, describe, expect, it, vi } from 'vitest'
import { floatOffsetName, watchFloatOffset } from '../src/float.ts'

afterEach(() => {
  vi.unstubAllGlobals()
  document.documentElement.removeAttribute('style')
})

function stubObserver() {
  const state = { fire: () => {}, disconnect: vi.fn() }
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(cb: () => void) {
        state.fire = cb
      }
      observe() {}
      disconnect = state.disconnect
    },
  )
  return state
}
const stack = (height: number) => {
  const el = document.createElement('div')
  Object.defineProperty(el, 'offsetHeight', { value: height, configurable: true, writable: true })
  return el
}
const read = (side: 'start' | 'end') => document.documentElement.style.getPropertyValue(floatOffsetName(side))

describe('watchFloatOffset', () => {
  it('names one variable for each side', () => {
    expect(floatOffsetName('end')).toBe('--ispa-float-offset-end')
    expect(floatOffsetName('start')).toBe('--ispa-float-offset-start')
  })

  it('sets the height of the stack plus 12px and the safe area on the root element', () => {
    stubObserver()
    const stop = watchFloatOffset(stack(48), 'end')
    expect(read('end')).toBe('calc(env(safe-area-inset-bottom) + 60px)')
    expect(read('start')).toBe('')
    stop()
  })

  it('follows the stack when its height changes', () => {
    const observer = stubObserver()
    const el = stack(48)
    const stop = watchFloatOffset(el, 'start')
    Object.defineProperty(el, 'offsetHeight', { value: 200, configurable: true })
    observer.fire()
    expect(read('start')).toBe('calc(env(safe-area-inset-bottom) + 212px)')
    stop()
  })

  it('removes the variable on cleanup, and leaves another stack\'s value alone', () => {
    stubObserver()
    const stop = watchFloatOffset(stack(48), 'end')
    stop()
    expect(read('end')).toBe('')
    const first = watchFloatOffset(stack(48), 'end')
    const second = watchFloatOffset(stack(100), 'end')
    first()
    expect(read('end')).toBe('calc(env(safe-area-inset-bottom) + 112px)')
    second()
    expect(read('end')).toBe('')
  })

  it('works without ResizeObserver: it measures once', () => {
    vi.stubGlobal('ResizeObserver', undefined)
    const stop = watchFloatOffset(stack(48), 'end')
    expect(read('end')).toBe('calc(env(safe-area-inset-bottom) + 60px)')
    stop()
  })
})
