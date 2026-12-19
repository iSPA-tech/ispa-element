import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createRotator } from '../src/rotate.ts'

beforeEach(() => vi.useFakeTimers())
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('createRotator', () => {
  it('cycles through the words at the interval', () => {
    const seen: number[] = []
    const r = createRotator(['a', 'b', 'c'], { interval: 1000, onChange: (i) => seen.push(i) })
    r.start()
    vi.advanceTimersByTime(3500)
    expect(seen).toEqual([1, 2, 0])
    expect(r.running).toBe(true)
  })

  it('stop halts it', () => {
    const onChange = vi.fn()
    const r = createRotator(['a', 'b'], { interval: 1000, onChange })
    r.start()
    r.stop()
    vi.advanceTimersByTime(5000)
    expect(onChange).not.toHaveBeenCalled()
    expect(r.running).toBe(false)
  })

  it('does not start under reduced motion', () => {
    vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('reduce'), media: q }))
    const onChange = vi.fn()
    const r = createRotator(['a', 'b'], { interval: 1000, onChange })
    r.start()
    vi.advanceTimersByTime(5000)
    expect(onChange).not.toHaveBeenCalled()
    expect(r.running).toBe(false)
  })

  it('holds still while reduced motion is on, also when it is turned on after the start', () => {
    let reduce = false
    vi.stubGlobal('matchMedia', (q: string) => ({ matches: reduce && q.includes('reduce'), media: q }))
    const seen: number[] = []
    const r = createRotator(['a', 'b', 'c'], { interval: 1000, onChange: (i) => seen.push(i) })
    r.start()
    vi.advanceTimersByTime(1000)
    reduce = true
    vi.advanceTimersByTime(5000)
    expect(seen).toEqual([1])
    reduce = false
    vi.advanceTimersByTime(1000)
    expect(seen).toEqual([1, 2])
    r.stop()
  })

  it('does not rotate fewer than two words', () => {
    const onChange = vi.fn()
    const r = createRotator(['only'], { interval: 1000, onChange })
    r.start()
    vi.advanceTimersByTime(5000)
    expect(onChange).not.toHaveBeenCalled()
  })

  it('pauses while the document is hidden and resumes after', () => {
    const onChange = vi.fn()
    const r = createRotator(['a', 'b'], { interval: 1000, onChange })
    r.start()
    Object.defineProperty(document, 'hidden', { value: true, configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))
    vi.advanceTimersByTime(5000)
    expect(onChange).not.toHaveBeenCalled()
    Object.defineProperty(document, 'hidden', { value: false, configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))
    vi.advanceTimersByTime(1000)
    expect(onChange).toHaveBeenCalledTimes(1)
    r.stop()
  })
})
