import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { timelineProgress, watchTimeline } from '../src/timeline.ts'

describe('timelineProgress', () => {
  it('lights the dots above the line and fills each segment up to it', () => {
    const { lit, fill } = timelineProgress([100, 300, 500, 700], 384)
    expect(lit).toEqual([true, true, false, false])
    expect(fill[0]).toBe(1)
    expect(fill[1]).toBeCloseTo(0.42)
    expect(fill[2]).toBe(0)
    expect(fill[3]).toBe(0)
  })

  it('lights everything and fills every line once the line is past the last dot', () => {
    const { lit, fill } = timelineProgress([100, 300, 500], 900)
    expect(lit).toEqual([true, true, true])
    expect(fill).toEqual([1, 1, 1])
  })

  it('lights nothing before the first dot', () => {
    const { lit, fill } = timelineProgress([100, 300], 50)
    expect(lit).toEqual([false, false])
    expect(fill).toEqual([0, 0])
  })

  it('handles no dots, one dot, dots at the same place and numbers that are not finite', () => {
    expect(timelineProgress([], 400)).toEqual({ lit: [], fill: [] })
    expect(timelineProgress([300], 400)).toEqual({ lit: [true], fill: [1] })
    expect(timelineProgress([300, 300], 400).fill).toEqual([1, 1])
    expect(timelineProgress([300, 300], 100).fill).toEqual([0, 0])
    const bad = timelineProgress([Number.NaN, 300], Number.NaN)
    expect(bad.lit).toEqual([false, false])
    expect(bad.fill.every((n) => n === 0)).toBe(true)
  })
})

let frames: Array<() => void> = []
beforeEach(() => {
  frames = []
  vi.stubGlobal('requestAnimationFrame', (fn: () => void) => frames.push(fn))
  vi.stubGlobal('cancelAnimationFrame', () => {})
  Object.defineProperty(window, 'innerHeight', { value: 800, configurable: true })
  Object.defineProperty(window, 'scrollY', { value: 0, configurable: true })
  Object.defineProperty(document.documentElement, 'scrollHeight', { value: 3000, configurable: true })
})
afterEach(() => {
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

const build = (tops: number[]) => {
  document.body.innerHTML = `<ol id="t">${tops.map((_, i) => `<li data-state="lit" data-i="${i}"><span data-part="line"><span data-part="line-fill" style="--fill:1"></span></span><span data-part="dot" data-top="${tops[i]}"></span></li>`).join('')}</ol>`
  document.querySelectorAll<HTMLElement>('[data-part="dot"]').forEach((dot) => {
    dot.getBoundingClientRect = () => ({ top: Number(dot.dataset.top), height: 10, bottom: 0, left: 0, right: 0, width: 10, x: 0, y: 0, toJSON: () => ({}) })
  })
  return document.getElementById('t') as HTMLElement
}
const states = () => Array.from(document.querySelectorAll('li')).map((li) => li.dataset.state)
const fills = () => Array.from(document.querySelectorAll<HTMLElement>('[data-part="line-fill"]')).map((el) => el.style.getPropertyValue('--fill'))

describe('watchTimeline', () => {
  it('sets the state of each item and the fill of each line from the middle of the viewport, and again on scroll', () => {
    const root = build([95, 295, 495, 695])
    const stop = watchTimeline(root)
    // The dots are 10px tall, so their middles are at 100, 300, 500 and 700; the line is at 400.
    expect(states()).toEqual(['lit', 'lit', 'idle', 'idle'])
    expect(fills()).toEqual(['1', '0.5', '0', '0'])
    document.querySelectorAll<HTMLElement>('[data-part="dot"]').forEach((dot) => (dot.dataset.top = String(Number(dot.dataset.top) - 250)))
    window.dispatchEvent(new Event('scroll'))
    frames.splice(0).forEach((fn) => fn())
    expect(states()).toEqual(['lit', 'lit', 'lit', 'idle'])
    stop()
  })

  it('moves the line down over the last half-screen of the page, so the last item lights at the end', () => {
    const root = build([95, 295, 495, 795])
    // 400px from the end: the line is still at the middle (400), so the dots at 500 and 800 are idle.
    Object.defineProperty(window, 'scrollY', { value: 3000 - 800 - 400, configurable: true })
    const stop = watchTimeline(root)
    expect(states()).toEqual(['lit', 'lit', 'idle', 'idle'])
    stop()
    // At the end of the page the line is at the bottom of the viewport.
    Object.defineProperty(window, 'scrollY', { value: 3000 - 800, configurable: true })
    const again = watchTimeline(root)
    expect(states()).toEqual(['lit', 'lit', 'lit', 'lit'])
    again()
  })

  it('lights everything on a page that cannot scroll', () => {
    Object.defineProperty(document.documentElement, 'scrollHeight', { value: 500, configurable: true })
    const root = build([95, 495, 795])
    const stop = watchTimeline(root)
    expect(states()).toEqual(['lit', 'lit', 'lit'])
    stop()
  })

  it('follows a panel that scrolls instead of the page', () => {
    const root = build([95, 295, 495, 695])
    Object.defineProperty(document.documentElement, 'scrollHeight', { value: 800, configurable: true })
    const panel = document.createElement('div')
    panel.style.overflowY = 'auto'
    document.body.append(panel)
    panel.append(root)
    Object.defineProperty(panel, 'scrollHeight', { value: 3000, configurable: true })
    Object.defineProperty(panel, 'clientHeight', { value: 600, configurable: true })
    panel.getBoundingClientRect = () => ({ top: 100, bottom: 700, height: 600, left: 0, right: 0, width: 0, x: 0, y: 100, toJSON: () => ({}) })
    const stop = watchTimeline(root)
    // The middle of the visible panel is at 400.
    expect(states()).toEqual(['lit', 'lit', 'idle', 'idle'])
    panel.scrollTop = 2400
    panel.dispatchEvent(new Event('scroll'))
    frames.splice(0).forEach((fn) => fn())
    // At the end of the panel the line is at its bottom (700).
    expect(states()).toEqual(['lit', 'lit', 'lit', 'lit'])
    stop()
  })

  it('works out the state of items added later, without a scroll', async () => {
    const root = build([95, 295])
    const stop = watchTimeline(root)
    const item = root.lastElementChild!.cloneNode(true) as HTMLElement
    item.dataset.state = 'lit'
    item.querySelector<HTMLElement>('[data-part="dot"]')!.getBoundingClientRect = () => ({ top: 900, height: 10, bottom: 0, left: 0, right: 0, width: 10, x: 0, y: 0, toJSON: () => ({}) })
    root.append(item)
    await Promise.resolve()
    expect(states()).toEqual(['lit', 'lit', 'idle'])
    stop()
  })

  it('puts everything back to lit and full when stopped', () => {
    const root = build([95, 495, 895])
    const stop = watchTimeline(root)
    expect(states()).toEqual(['lit', 'idle', 'idle'])
    stop()
    expect(states()).toEqual(['lit', 'lit', 'lit'])
    expect(fills()).toEqual(['', '', ''])
    window.dispatchEvent(new Event('scroll'))
    frames.splice(0).forEach((fn) => fn())
    expect(states()).toEqual(['lit', 'lit', 'lit'])
  })
})
