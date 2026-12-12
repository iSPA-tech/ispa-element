import { afterEach, describe, expect, it, vi } from 'vitest'
import { measureIndicator, observeIndicator } from '../src/index.ts'

const box = (left: number, width: number, borderLeft = 0) => {
  const el = document.createElement('div')
  el.getBoundingClientRect = () => ({ left, width, top: 0, right: left + width, bottom: 10, height: 10, x: left, y: 0, toJSON: () => ({}) })
  Object.defineProperty(el, 'clientLeft', { value: borderLeft })
  return el
}

afterEach(() => vi.unstubAllGlobals())

describe('measureIndicator', () => {
  it('measureIndicator returns offset relative to track', () => {
    // Track at 100px from the viewport edge; the option starts 64px into it.
    expect(measureIndicator(box(100, 300), box(164, 90))).toEqual({ x: 64, width: 90 })
    // The same layout scrolled or moved gives the same answer.
    expect(measureIndicator(box(-40, 300), box(24, 90))).toEqual({ x: 64, width: 90 })
  })

  it('measures from inside the track border', () => {
    expect(measureIndicator(box(100, 300, 2), box(106, 90))).toEqual({ x: 4, width: 90 })
  })
})

describe('observeIndicator', () => {
  it('applies once at the start and again on every resize, until disconnected', () => {
    let fire: () => void = () => {}
    const disconnect = vi.fn()
    const observed: Element[] = []
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(cb: () => void) {
          fire = cb
        }
        observe(el: Element) {
          observed.push(el)
        }
        disconnect = disconnect
      },
    )
    const track = box(0, 300)
    let active: HTMLElement | null = box(10, 80)
    const apply = vi.fn()
    const stop = observeIndicator(track, () => active, apply)
    expect(apply).toHaveBeenLastCalledWith({ x: 10, width: 80 })
    expect(observed).toEqual([track])

    active = box(120, 140)
    fire()
    expect(apply).toHaveBeenLastCalledWith({ x: 120, width: 140 })

    // Nothing active: the caller is told, so it can hide the indicator.
    active = null
    fire()
    expect(apply).toHaveBeenLastCalledWith(null)

    stop()
    expect(disconnect).toHaveBeenCalledOnce()
  })

  it('still applies once where ResizeObserver is missing', () => {
    vi.stubGlobal('ResizeObserver', undefined)
    const apply = vi.fn()
    const stop = observeIndicator(box(0, 300), () => box(30, 60), apply)
    expect(apply).toHaveBeenCalledExactlyOnceWith({ x: 30, width: 60 })
    expect(() => stop()).not.toThrow()
  })
})
