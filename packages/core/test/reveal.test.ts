import { afterEach, describe, expect, it, vi } from 'vitest'
import { observeReveal } from '../src/index.ts'

type Entry = Partial<IntersectionObserverEntry>

/** A controllable IntersectionObserver: the test decides when entries arrive. */
function stubObserver() {
  const state = {
    fire: (_entries: Entry[]) => {},
    observed: [] as Element[],
    options: undefined as IntersectionObserverInit | undefined,
    unobserve: vi.fn(),
    disconnect: vi.fn(),
  }
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(cb: (entries: Entry[]) => void, options?: IntersectionObserverInit) {
        state.fire = cb
        state.options = options
      }
      observe(el: Element) {
        state.observed.push(el)
      }
      unobserve = state.unobserve
      disconnect = state.disconnect
    },
  )
  return state
}

const reducedMotion = (matches: boolean) =>
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: matches && query.includes('reduce'), media: query }))

/** An element with a fixed place on the page; jsdom's own rectangles are all zero. */
const placed = (top: number, height = 100) => {
  const el = document.createElement('div')
  el.getBoundingClientRect = () => ({ top, bottom: top + height, left: 0, right: 300, width: 300, height, x: 0, y: top, toJSON: () => ({}) })
  return el
}

afterEach(() => vi.unstubAllGlobals())

describe('observeReveal', () => {
  it('reveals elements visible at init', () => {
    const io = stubObserver()
    const el = placed(40)
    const onReveal = vi.fn()
    observeReveal(el, { onReveal })
    // No observer round trip: an element on screen at the start is never left waiting.
    expect(onReveal).toHaveBeenCalledExactlyOnceWith(el)
    expect(io.observed).toEqual([])
  })

  it('reveals an element below the fold when it scrolls into view', () => {
    const io = stubObserver()
    const el = placed(window.innerHeight + 500)
    const onReveal = vi.fn()
    observeReveal(el, { onReveal })
    expect(onReveal).not.toHaveBeenCalled()
    expect(io.observed).toEqual([el])

    io.fire([{ target: el, isIntersecting: false, intersectionRatio: 0 }])
    expect(onReveal).not.toHaveBeenCalled()
    io.fire([{ target: el, isIntersecting: true, intersectionRatio: 0.4 }])
    expect(onReveal).toHaveBeenCalledExactlyOnceWith(el)
  })

  it('reveals once by default', () => {
    const io = stubObserver()
    const el = placed(window.innerHeight + 500)
    const onReveal = vi.fn()
    observeReveal(el, { onReveal })
    io.fire([{ target: el, isIntersecting: true, intersectionRatio: 1 }])
    expect(io.disconnect).toHaveBeenCalledOnce()
    io.fire([{ target: el, isIntersecting: true, intersectionRatio: 1 }])
    expect(onReveal).toHaveBeenCalledOnce()
  })

  it('reveals on every entry when once is false', () => {
    const io = stubObserver()
    const el = placed(window.innerHeight + 500)
    const onReveal = vi.fn()
    observeReveal(el, { once: false, onReveal })
    io.fire([{ target: el, isIntersecting: true, intersectionRatio: 1 }])
    io.fire([{ target: el, isIntersecting: false, intersectionRatio: 0 }])
    io.fire([{ target: el, isIntersecting: true, intersectionRatio: 1 }])
    expect(onReveal).toHaveBeenCalledTimes(2)
    expect(io.disconnect).not.toHaveBeenCalled()
  })

  it('waits for the threshold, but never asks a tall element for more than the viewport can show', () => {
    const io = stubObserver()
    const el = placed(window.innerHeight + 500, 5000)
    const onReveal = vi.fn()
    observeReveal(el, { threshold: 0.5, onReveal })
    expect(io.options?.threshold).toEqual([0, 0.5])

    const viewport = { height: 800 } as DOMRectReadOnly
    io.fire([{ target: el, isIntersecting: true, intersectionRatio: 0.02, intersectionRect: { height: 100 } as DOMRectReadOnly, rootBounds: viewport }])
    expect(onReveal).not.toHaveBeenCalled()
    // 5000px can never be half visible in an 800px viewport; half of the viewport is enough.
    io.fire([{ target: el, isIntersecting: true, intersectionRatio: 0.09, intersectionRect: { height: 450 } as DOMRectReadOnly, rootBounds: viewport }])
    expect(onReveal).toHaveBeenCalledOnce()
  })

  it('calls onReveal at once under reduced motion', () => {
    const io = stubObserver()
    reducedMotion(true)
    const el = placed(window.innerHeight + 500)
    const onReveal = vi.fn()
    const stop = observeReveal(el, { onReveal })
    expect(onReveal).toHaveBeenCalledExactlyOnceWith(el)
    expect(io.observed).toEqual([])
    expect(() => stop()).not.toThrow()
  })

  it('falls back when IntersectionObserver is missing', () => {
    vi.stubGlobal('IntersectionObserver', undefined)
    const el = placed(window.innerHeight + 500)
    const onReveal = vi.fn()
    const stop = observeReveal(el, { onReveal })
    expect(onReveal).toHaveBeenCalledExactlyOnceWith(el)
    expect(() => stop()).not.toThrow()
  })

  it('cleanup disconnects', () => {
    const io = stubObserver()
    const el = placed(window.innerHeight + 500)
    const onReveal = vi.fn()
    const stop = observeReveal(el, { onReveal })
    stop()
    expect(io.disconnect).toHaveBeenCalledOnce()
    io.fire([{ target: el, isIntersecting: true, intersectionRatio: 1 }])
    expect(onReveal).not.toHaveBeenCalled()
  })
})
