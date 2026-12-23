import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { observeScroll as observe, scrollToTop } from '../src/scroll.ts'

let frames: Array<() => void> = []
const stops: Array<() => void> = []
const observeScroll: typeof observe = (...args) => {
  const stop = observe(...args)
  stops.push(stop)
  return stop
}
const runFrames = () => {
  const queued = frames
  frames = []
  queued.forEach((fn) => fn())
}
const setPage = (opts: { y?: number; height?: number; viewport?: number }) => {
  Object.defineProperty(window, 'scrollY', { value: opts.y ?? 0, configurable: true })
  Object.defineProperty(window, 'innerHeight', { value: opts.viewport ?? 800, configurable: true })
  Object.defineProperty(document.documentElement, 'scrollHeight', { value: opts.height ?? 2000, configurable: true })
}
const scrollTo = (y: number) => {
  Object.defineProperty(window, 'scrollY', { value: y, configurable: true })
  window.dispatchEvent(new Event('scroll'))
  runFrames()
}

beforeEach(() => {
  frames = []
  vi.stubGlobal('requestAnimationFrame', (fn: () => void) => frames.push(fn))
  vi.stubGlobal('cancelAnimationFrame', () => {})
  setPage({})
})
afterEach(() => {
  stops.splice(0).forEach((stop) => stop())
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

describe('observeScroll', () => {
  it('reports once at start', () => {
    const calls: unknown[] = []
    observeScroll((s) => calls.push(s))
    expect(calls).toEqual([{ y: 0, progress: 0, direction: 'none' }])
  })

  it('reports page progress and direction on scroll', () => {
    const calls: Array<{ y: number; progress: number; direction: string }> = []
    observeScroll((s) => calls.push(s))
    scrollTo(600)
    expect(calls.at(-1)).toEqual({ y: 600, progress: 0.5, direction: 'down' })
    scrollTo(300)
    expect(calls.at(-1)).toEqual({ y: 300, progress: 0.25, direction: 'up' })
  })

  it('throttles several scroll events into one frame', () => {
    const onChange = vi.fn()
    observeScroll(onChange)
    window.dispatchEvent(new Event('scroll'))
    window.dispatchEvent(new Event('scroll'))
    window.dispatchEvent(new Event('resize'))
    expect(frames).toHaveLength(1)
    runFrames()
    expect(onChange).toHaveBeenCalledTimes(2)
  })

  it('clamps progress to 0..1', () => {
    const calls: Array<{ progress: number }> = []
    observeScroll((s) => calls.push(s))
    scrollTo(5000)
    expect(calls.at(-1)!.progress).toBe(1)
    scrollTo(-50)
    expect(calls.at(-1)!.progress).toBe(0)
  })

  it('gives 0 on a page that cannot scroll, never NaN', () => {
    setPage({ height: 800, viewport: 800 })
    const calls: Array<{ progress: number }> = []
    observeScroll((s) => calls.push(s))
    window.dispatchEvent(new Event('scroll'))
    runFrames()
    setPage({ height: 300, viewport: 800 })
    window.dispatchEvent(new Event('resize'))
    runFrames()
    expect(calls.every((s) => s.progress === 0)).toBe(true)
  })

  it('measures progress through a target element', () => {
    const target = document.createElement('article')
    document.body.append(target)
    let top = 500
    target.getBoundingClientRect = () => ({ top, bottom: top + 2000, height: 2000, left: 0, right: 0, width: 0, x: 0, y: top, toJSON: () => ({}) })
    const calls: Array<{ progress: number }> = []
    observeScroll((s) => calls.push(s), target)
    expect(calls.at(-1)!.progress).toBe(0)
    top = -600
    window.dispatchEvent(new Event('scroll'))
    runFrames()
    expect(calls.at(-1)!.progress).toBe(0.5)
    top = -1200
    window.dispatchEvent(new Event('scroll'))
    runFrames()
    expect(calls.at(-1)!.progress).toBe(1)
    top = -4000
    window.dispatchEvent(new Event('scroll'))
    runFrames()
    expect(calls.at(-1)!.progress).toBe(1)
  })

  it('gives 0 for a target no taller than the viewport', () => {
    const target = document.createElement('article')
    target.getBoundingClientRect = () => ({ top: -10, bottom: 390, height: 400, left: 0, right: 0, width: 0, x: 0, y: -10, toJSON: () => ({}) })
    const calls: Array<{ progress: number }> = []
    observeScroll((s) => calls.push(s), target)
    expect(calls.at(-1)!.progress).toBe(0)
  })

  it('hears a panel that scrolls around the target, and no other scroller', () => {
    document.body.innerHTML = '<div id="panel"><article id="target"></article></div><div id="other"></div>'
    const onChange = vi.fn()
    observeScroll(onChange, document.getElementById('target'))
    document.getElementById('other')!.dispatchEvent(new Event('scroll'))
    runFrames()
    expect(onChange).toHaveBeenCalledTimes(1)
    document.getElementById('panel')!.dispatchEvent(new Event('scroll'))
    runFrames()
    expect(onChange).toHaveBeenCalledTimes(2)
  })

  it('cleanup removes the listeners and cancels a pending frame', () => {
    const onChange = vi.fn()
    const stop = observeScroll(onChange)
    stop()
    window.dispatchEvent(new Event('scroll'))
    runFrames()
    expect(onChange).toHaveBeenCalledTimes(1)
  })
})

describe('scrollToTop', () => {
  const scrollSpy = vi.fn()
  beforeEach(() => {
    scrollSpy.mockReset()
    window.scrollTo = scrollSpy as unknown as typeof window.scrollTo
    document.body.innerHTML = '<header><a id="skip" href="#main">Skip</a></header><main><button id="first">First</button><a href="/x">Two</a></main>'
  })

  it('scrolls smoothly and moves focus to the first focusable element of main', () => {
    scrollToTop()
    expect(scrollSpy).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' })
    expect(document.activeElement?.id).toBe('first')
  })

  it('scrolls at once under reduced motion', () => {
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('reduce'), media: query }))
    scrollToTop()
    expect(scrollSpy).toHaveBeenCalledWith({ top: 0, behavior: 'auto' })
  })

  it('uses the body when there is no main, and falls back to main itself when nothing in it can take focus', () => {
    document.body.innerHTML = '<a id="top" href="/">Home</a>'
    scrollToTop()
    expect(document.activeElement?.id).toBe('top')
    document.body.innerHTML = '<main id="m"><p>Text</p></main>'
    scrollToTop()
    expect(document.activeElement?.id).toBe('m')
  })
})
