import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { observeHeadings } from '../src/toc.ts'

type Entry = { target: Element; isIntersecting: boolean; boundingClientRect: { top: number }; rootBounds: { top: number } | null }
let fire: (entries: Entry[]) => void = () => {}
let options: IntersectionObserverInit | undefined
const disconnect = vi.fn()

beforeEach(() => {
  disconnect.mockClear()
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(cb: (entries: Entry[]) => void, init?: IntersectionObserverInit) {
        fire = cb
        options = init
      }
      observe() {}
      disconnect = disconnect
    },
  )
  document.body.innerHTML = ['a', 'b', 'c'].map((id) => `<h2 id="${id}">${id}</h2>`).join('')
})
afterEach(() => {
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

const entry = (id: string, top: number, intersecting = false): Entry => ({
  target: document.getElementById(id)!,
  isIntersecting: intersecting,
  boundingClientRect: { top },
  rootBounds: { top: 0 },
})

describe('observeHeadings', () => {
  it('uses a reading line at the top 30% of the window', () => {
    observeHeadings(['a'], () => {})
    expect(options?.rootMargin).toBe('0px 0px -70% 0px')
  })

  it('reports the last heading above the line', () => {
    const seen: Array<string | null> = []
    observeHeadings(['a', 'b', 'c'], (id) => seen.push(id))
    fire([entry('a', -300), entry('b', 80, true), entry('c', 900)])
    expect(seen.at(-1)).toBe('b')
    fire([entry('b', -40), entry('c', 120, true)])
    expect(seen.at(-1)).toBe('c')
  })

  it('reports the first when none is above the line', () => {
    const seen: Array<string | null> = []
    observeHeadings(['a', 'b', 'c'], (id) => seen.push(id))
    fire([entry('a', 700), entry('b', 1200), entry('c', 1900)])
    expect(seen.at(-1)).toBe('a')
  })

  it('reports null for no ids and never observes', () => {
    const onActive = vi.fn()
    const stop = observeHeadings([], onActive)
    expect(onActive).toHaveBeenCalledWith(null)
    stop()
  })

  it('does not report the same id twice and ignores ids missing from the page', () => {
    const onActive = vi.fn()
    observeHeadings(['a', 'ghost', 'b'], onActive)
    fire([entry('a', 10, true)])
    fire([entry('b', 900)])
    expect(onActive).toHaveBeenCalledTimes(1)
    expect(onActive).toHaveBeenCalledWith('a')
  })

  it('cleanup disconnects', () => {
    const stop = observeHeadings(['a'], () => {})
    stop()
    expect(disconnect).toHaveBeenCalled()
  })
})
