import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createCarousel } from '../src/carousel.ts'

type Entry = { target: Element; isIntersecting: boolean; intersectionRatio: number }
let fire: (entries: Entry[]) => void = () => {}
const disconnect = vi.fn()

beforeEach(() => {
  vi.useFakeTimers()
  disconnect.mockClear()
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(cb: (entries: Entry[]) => void) {
        fire = cb
      }
      observe() {}
      disconnect = disconnect
    },
  )
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

function setup(count = 3, opts: Partial<Parameters<typeof createCarousel>[1]> = {}) {
  const root = document.createElement('div')
  const viewport = document.createElement('div')
  for (let i = 0; i < count; i++) {
    const slide = document.createElement('div')
    Object.defineProperty(slide, 'offsetLeft', { value: i * 300 })
    viewport.append(slide)
  }
  root.append(viewport)
  document.body.append(root)
  const scrollTo = vi.fn()
  viewport.scrollTo = scrollTo as unknown as typeof viewport.scrollTo
  const onChange = vi.fn()
  const c = createCarousel(viewport, { loop: false, autoplay: false, interval: 1000, onChange, ...opts })
  return { c, viewport, root, scrollTo, onChange, slides: [...viewport.children] as HTMLElement[] }
}
const show = (slide: Element) => fire([{ target: slide, isIntersecting: true, intersectionRatio: 0.9 }])

describe('createCarousel', () => {
  it('goTo scrolls the viewport to the slide', () => {
    const { c, scrollTo } = setup()
    c.goTo(2)
    expect(scrollTo).toHaveBeenCalledWith({ left: 600, behavior: 'smooth' })
  })

  it('goTo is instant under reduced motion', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }))
    const { c, scrollTo } = setup()
    c.goTo(1)
    expect(scrollTo).toHaveBeenCalledWith({ left: 300, behavior: 'instant' })
  })

  it('the visible slide becomes the index and is reported', () => {
    const { c, slides, onChange } = setup()
    show(slides[1]!)
    expect(c.index).toBe(1)
    expect(onChange).toHaveBeenCalledWith(1)
  })

  it('a slide that is leaving the viewport does not become the index', () => {
    const { c, slides } = setup()
    show(slides[1]!)
    fire([{ target: slides[0]!, isIntersecting: true, intersectionRatio: 0.4 }])
    expect(c.index).toBe(1)
  })

  it('with several slides in view the first of them is the index and the last one in view sets atEnd', () => {
    const { c, slides } = setup(5)
    fire(slides.slice(0, 3).map((target) => ({ target, isIntersecting: true, intersectionRatio: 1 })))
    expect(c.index).toBe(0)
    expect(c.atEnd).toBe(false)
    fire([{ target: slides[0]!, isIntersecting: false, intersectionRatio: 0 }, { target: slides[3]!, isIntersecting: true, intersectionRatio: 1 }, { target: slides[4]!, isIntersecting: true, intersectionRatio: 1 }])
    expect(c.index).toBe(1)
    expect(c.atEnd).toBe(true)
  })

  it('next at the end does nothing without loop and wraps with loop', () => {
    const flat = setup(3)
    show(flat.slides[2]!)
    flat.scrollTo.mockClear()
    flat.c.next()
    expect(flat.scrollTo).not.toHaveBeenCalled()
    const looped = setup(3, { loop: true })
    show(looped.slides[2]!)
    looped.c.next()
    expect(looped.scrollTo).toHaveBeenCalledWith(expect.objectContaining({ left: 0 }))
    looped.c.prev()
    expect(looped.scrollTo).toHaveBeenLastCalledWith(expect.objectContaining({ left: 600 }))
  })

  it('autoplay advances at the interval and wraps at the end', () => {
    const { c, scrollTo } = setup(2, { autoplay: true })
    expect(c.playing).toBe(true)
    vi.advanceTimersByTime(1000)
    expect(scrollTo).toHaveBeenLastCalledWith(expect.objectContaining({ left: 300 }))
    c.goTo(1)
    vi.advanceTimersByTime(1000)
    expect(scrollTo).toHaveBeenLastCalledWith(expect.objectContaining({ left: 0 }))
  })

  it('pause stops it and play resumes it', () => {
    const { c, scrollTo } = setup(3, { autoplay: true })
    c.pause()
    vi.advanceTimersByTime(5000)
    expect(scrollTo).not.toHaveBeenCalled()
    expect(c.playing).toBe(false)
    c.play()
    vi.advanceTimersByTime(1000)
    expect(scrollTo).toHaveBeenCalledTimes(1)
  })

  it('autoplay does not run under reduced motion', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }))
    const { c, scrollTo } = setup(3, { autoplay: true })
    vi.advanceTimersByTime(5000)
    expect(scrollTo).not.toHaveBeenCalled()
    expect(c.playing).toBe(false)
  })

  it('autoplay holds still once reduced motion is turned on after the start', () => {
    let reduce = false
    vi.stubGlobal('matchMedia', () => ({ matches: reduce }))
    const { scrollTo } = setup(3, { autoplay: true })
    vi.advanceTimersByTime(1000)
    expect(scrollTo).toHaveBeenCalledTimes(1)
    reduce = true
    vi.advanceTimersByTime(5000)
    expect(scrollTo).toHaveBeenCalledTimes(1)
    reduce = false
    vi.advanceTimersByTime(1000)
    expect(scrollTo).toHaveBeenCalledTimes(2)
  })

  it('hover and focus-within pause autoplay', () => {
    const { root, scrollTo } = setup(3, { autoplay: true })
    root.dispatchEvent(new Event('mouseenter'))
    vi.advanceTimersByTime(3000)
    expect(scrollTo).not.toHaveBeenCalled()
    root.dispatchEvent(new Event('mouseleave'))
    root.dispatchEvent(new FocusEvent('focusin', { bubbles: true }))
    vi.advanceTimersByTime(3000)
    expect(scrollTo).not.toHaveBeenCalled()
    root.dispatchEvent(new FocusEvent('focusout', { bubbles: true }))
    vi.advanceTimersByTime(1000)
    expect(scrollTo).toHaveBeenCalledTimes(1)
  })

  it('does not advance while the document is hidden', () => {
    const { scrollTo } = setup(3, { autoplay: true })
    Object.defineProperty(document, 'hidden', { value: true, configurable: true })
    vi.advanceTimersByTime(3000)
    Object.defineProperty(document, 'hidden', { value: false, configurable: true })
    expect(scrollTo).not.toHaveBeenCalled()
  })

  it('destroy removes the observer and the timer', () => {
    const { c, scrollTo, root } = setup(3, { autoplay: true })
    c.destroy()
    vi.advanceTimersByTime(5000)
    root.dispatchEvent(new Event('mouseenter'))
    expect(scrollTo).not.toHaveBeenCalled()
    expect(disconnect).toHaveBeenCalled()
  })

  it('an empty viewport does nothing and does not throw', () => {
    const { c, scrollTo } = setup(0, { autoplay: true })
    c.next()
    c.goTo(3)
    vi.advanceTimersByTime(3000)
    expect(scrollTo).not.toHaveBeenCalled()
    expect(c.index).toBe(0)
  })
})
