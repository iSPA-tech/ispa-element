import { afterEach, describe, expect, it, vi } from 'vitest'
import { countUp, odometerDigits } from '../src/index.ts'
import { mockRaf } from './raf.ts'

afterEach(() => vi.unstubAllGlobals())

describe('countUp', () => {
  it('countUp reaches target', () => {
    const raf = mockRaf()
    const frames: number[] = []
    countUp({ from: 0, to: 100, duration: 200, onFrame: (v) => frames.push(v) })
    expect(frames).toEqual([])
    raf.step(16) // first frame sets the start time
    raf.step(100)
    expect(frames.at(-1)).toBeGreaterThan(0)
    expect(frames.at(-1)).toBeLessThan(100)
    raf.step(100)
    expect(frames.at(-1)).toBe(100)
    expect(raf.pending).toBe(0)
    // Values only move towards the target.
    expect(frames).toEqual([...frames].sort((a, b) => a - b))
  })

  it('counts down as well', () => {
    const raf = mockRaf()
    const frames: number[] = []
    countUp({ from: 50, to: 10, duration: 100, onFrame: (v) => frames.push(v) })
    raf.step(0)
    raf.step(50)
    raf.step(50)
    expect(frames.at(-1)).toBe(10)
    expect(Math.min(...frames)).toBe(10)
    expect(Math.max(...frames)).toBeLessThanOrEqual(50)
  })

  it('zero duration is immediate', () => {
    const raf = mockRaf()
    const onFrame = vi.fn()
    countUp({ from: 0, to: 42, duration: 0, onFrame })
    expect(onFrame).toHaveBeenCalledExactlyOnceWith(42)
    expect(raf.pending).toBe(0)
  })

  it('is immediate where requestAnimationFrame is missing', () => {
    vi.stubGlobal('requestAnimationFrame', undefined)
    const onFrame = vi.fn()
    countUp({ from: 0, to: 7, duration: 200, onFrame })
    expect(onFrame).toHaveBeenCalledExactlyOnceWith(7)
  })

  it('retargets mid-animation', () => {
    const raf = mockRaf()
    const frames: number[] = []
    const run = countUp({ from: 0, to: 100, duration: 200, onFrame: (v) => frames.push(v) })
    raf.step(0)
    raf.step(100) // half time
    const atHalf = frames.at(-1)!
    run.retarget(40)
    raf.step(16)
    raf.step(100)
    raf.step(100)
    expect(frames.at(-1)).toBe(40)
    expect(raf.pending).toBe(0)
    // Never overshoots: after the retarget every value lies between the value at half time and the new target.
    const after = frames.slice(frames.indexOf(atHalf) + 1)
    for (const v of after) {
      expect(v).toBeGreaterThanOrEqual(Math.min(atHalf, 40))
      expect(v).toBeLessThanOrEqual(Math.max(atHalf, 40))
    }
    // The old target is never reached.
    expect(Math.max(...frames)).toBeLessThan(100)
  })

  it('does not overshoot with an ease that leaves the 0 to 1 range', () => {
    const raf = mockRaf()
    const frames: number[] = []
    countUp({ from: 0, to: 10, duration: 100, onFrame: (v) => frames.push(v), ease: (t) => t * 1.8 })
    raf.step(0)
    for (let i = 0; i < 12; i++) raf.step(10)
    expect(Math.max(...frames)).toBe(10)
    expect(frames.at(-1)).toBe(10)
  })

  it('retarget after the end starts a new run', () => {
    const raf = mockRaf()
    const frames: number[] = []
    const run = countUp({ from: 0, to: 10, duration: 100, onFrame: (v) => frames.push(v) })
    raf.step(0)
    raf.step(100)
    expect(frames.at(-1)).toBe(10)
    run.retarget(20)
    raf.step(0)
    raf.step(100)
    expect(frames.at(-1)).toBe(20)
  })

  it('cancel stops further frames', () => {
    const raf = mockRaf()
    const onFrame = vi.fn()
    const run = countUp({ from: 0, to: 100, duration: 200, onFrame })
    raf.step(0)
    run.cancel()
    raf.step(100)
    raf.step(100)
    expect(raf.pending).toBe(0)
    expect(onFrame.mock.calls.every(([v]) => v < 100)).toBe(true)
  })
})

describe('odometerDigits', () => {
  it('odometerDigits keeps separators', () => {
    expect(odometerDigits('1.234')).toEqual([
      { char: '1', digit: 1 },
      { char: '.', digit: null },
      { char: '2', digit: 2 },
      { char: '3', digit: 3 },
      { char: '4', digit: 4 },
    ])
  })

  it('treats signs, spaces and currency marks as plain characters', () => {
    expect(odometerDigits('-5 ₫').map((d) => d.digit)).toEqual([null, 5, null, null])
    expect(odometerDigits('')).toEqual([])
  })
})
