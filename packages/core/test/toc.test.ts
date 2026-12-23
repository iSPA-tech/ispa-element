import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { goToHeading, chipStripTarget, observeHeadings, scrollChipIntoStrip } from '../src/toc.ts'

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

describe('goToHeading', () => {
  it('scrolls, keeps the state of the router and moves the focus to the heading', () => {
    document.body.innerHTML = '<h2 id="intro">Intro</h2>'
    Element.prototype.scrollIntoView = vi.fn()
    history.replaceState({ position: 3 }, '')
    const event = new Event('click', { cancelable: true })
    expect(goToHeading(event, 'intro')).toBe(true)
    expect(event.defaultPrevented).toBe(true)
    expect(history.state).toEqual({ position: 3 })
    expect(location.hash).toBe('#intro')
    expect(document.activeElement?.id).toBe('intro')
    expect(goToHeading(new Event('click', { cancelable: true }), 'gone')).toBe(false)
  })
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

describe('chipStripTarget', () => {
  // A strip 300px wide that is scrolled to `scrollLeft`, and a chip at `left` with `width`.
  const target = (scrollLeft: number, left: number, width: number) => chipStripTarget({ scrollLeft, clientWidth: 300, scrollWidth: 1200 }, { offsetLeft: left, offsetWidth: width })

  it('stays where it is while the chip is fully inside the strip', () => {
    expect(target(100, 150, 80)).toBeNull()
    expect(target(0, 0, 100)).toBeNull()
    expect(target(100, 100, 200)).toBeNull()
  })

  it('moves left just enough to show a chip that starts before the strip', () => {
    expect(target(200, 150, 80)).toBe(150 - 8)
    expect(target(200, 4, 80)).toBe(0)
  })

  it('moves right just enough to show a chip that ends after the strip', () => {
    expect(target(0, 280, 80)).toBe(280 + 80 - 300 + 8)
    expect(target(0, 1150, 50)).toBe(1200 - 300)
  })

  it('shows the start of a chip wider than the strip', () => {
    expect(target(0, 400, 500)).toBe(400 - 8)
  })

  it('never goes below zero or beyond the end of the strip', () => {
    expect(target(50, 6, 40)).toBe(0)
    expect(target(0, 1190, 10)).toBe(900)
  })
})

describe('scrollChipIntoStrip', () => {
  it('scrolls the strip itself, never the page', () => {
    document.body.innerHTML = '<div id="strip"><a id="chip">One</a></div>'
    const strip = document.getElementById('strip')!
    const chip = document.getElementById('chip')!
    Object.defineProperties(strip, { clientWidth: { value: 300 }, scrollWidth: { value: 1200 } })
    Object.defineProperties(chip, { offsetLeft: { value: 500 }, offsetWidth: { value: 80 } })
    const stripScroll = vi.fn()
    const chipScroll = vi.fn()
    strip.scrollTo = stripScroll as never
    chip.scrollIntoView = chipScroll
    scrollChipIntoStrip(strip, chip, 'smooth')
    expect(stripScroll).toHaveBeenCalledWith({ left: 500 + 80 - 300 + 8, behavior: 'smooth' })
    expect(chipScroll).not.toHaveBeenCalled()
    strip.scrollLeft = 300
    stripScroll.mockClear()
    scrollChipIntoStrip(strip, chip, 'auto')
    expect(stripScroll).not.toHaveBeenCalled()
  })
})
