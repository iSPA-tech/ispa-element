import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { trackPointer } from '../src/pointer.ts'

let frames: Array<() => void> = []
const runFrames = () => {
  const queued = frames
  frames = []
  queued.forEach((fn) => fn())
}
const finePointer = (matches: boolean) =>
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: matches && query === '(hover: hover) and (pointer: fine)', media: query }))
const move = (el: HTMLElement, clientX: number, clientY: number, pointerType = 'mouse') => {
  const event = new MouseEvent('pointermove', { clientX, clientY, bubbles: true })
  Object.defineProperty(event, 'pointerType', { value: pointerType })
  el.dispatchEvent(event)
}
const box = () => {
  const el = document.createElement('div')
  el.getBoundingClientRect = () => ({ left: 100, top: 50, width: 300, height: 200, right: 400, bottom: 250, x: 100, y: 50, toJSON() {} })
  document.body.append(el)
  return el
}

beforeEach(() => {
  frames = []
  vi.stubGlobal('requestAnimationFrame', (fn: () => void) => frames.push(fn))
  vi.stubGlobal('cancelAnimationFrame', () => {
    frames = []
  })
  finePointer(true)
})
afterEach(() => {
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

describe('trackPointer', () => {
  it('sets --x and --y as pixels from the element top-left corner', () => {
    const el = box()
    const stop = trackPointer(el)
    move(el, 160, 90)
    runFrames()
    expect(el.style.getPropertyValue('--x')).toBe('60px')
    expect(el.style.getPropertyValue('--y')).toBe('40px')
    stop()
  })

  it('writes once for each animation frame, with the last position', () => {
    const el = box()
    const stop = trackPointer(el)
    move(el, 110, 60)
    move(el, 130, 80)
    move(el, 150, 100)
    expect(frames).toHaveLength(1)
    runFrames()
    expect(el.style.getPropertyValue('--x')).toBe('50px')
    expect(el.style.getPropertyValue('--y')).toBe('50px')
    stop()
  })

  it('does nothing without a fine hovering pointer', () => {
    finePointer(false)
    const el = box()
    const stop = trackPointer(el)
    move(el, 160, 90)
    runFrames()
    expect(el.style.getPropertyValue('--x')).toBe('')
    expect(() => stop()).not.toThrow()
  })

  it('does nothing where matchMedia does not exist', () => {
    vi.stubGlobal('matchMedia', undefined)
    const el = box()
    const stop = trackPointer(el)
    move(el, 160, 90)
    runFrames()
    expect(el.style.getPropertyValue('--x')).toBe('')
    stop()
  })

  it('ignores a touch or pen contact', () => {
    const el = box()
    const stop = trackPointer(el)
    move(el, 160, 90, 'touch')
    move(el, 160, 90, 'pen')
    expect(frames).toHaveLength(0)
    expect(el.style.getPropertyValue('--x')).toBe('')
    stop()
  })

  it('the cleanup stops listening, cancels a pending frame and removes the variables', () => {
    const el = box()
    const stop = trackPointer(el)
    move(el, 160, 90)
    runFrames()
    move(el, 170, 95)
    stop()
    expect(frames).toHaveLength(0)
    expect(el.style.getPropertyValue('--x')).toBe('')
    expect(el.style.getPropertyValue('--y')).toBe('')
    move(el, 180, 100)
    runFrames()
    expect(el.style.getPropertyValue('--x')).toBe('')
  })
})
