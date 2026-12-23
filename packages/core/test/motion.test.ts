import { afterEach, describe, expect, it, vi } from 'vitest'
import { marqueeSeconds, prefersReducedMotion, readDuration, watchExpressiveMotion } from '../src/index.ts'

const withToken = (value: string) => {
  const el = document.createElement('div')
  el.style.setProperty('--transition-duration-base', value)
  document.body.append(el)
  return el
}
const mockReduced = (matches: boolean) =>
  vi.stubGlobal('matchMedia', (q: string) => ({ matches: matches && q.includes('reduce'), media: q }))

afterEach(() => {
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

describe('watchExpressiveMotion', () => {
  it('follows the switch and the OS setting while it runs', async () => {
    let reduce = false
    let changed = () => {}
    vi.stubGlobal('matchMedia', () => ({ get matches() { return reduce }, addEventListener: (_: string, fn: () => void) => (changed = fn), removeEventListener: () => (changed = () => {}) }))
    document.body.innerHTML = '<div data-motion="expressive"><p></p></div>'
    const seen: boolean[] = []
    const stop = watchExpressiveMotion(() => document.querySelector('p'), (on) => seen.push(on))
    reduce = true
    changed()
    reduce = false
    changed()
    document.querySelector('div')!.removeAttribute('data-motion')
    await Promise.resolve()
    expect(seen).toEqual([true, false, true, false])
    stop()
    document.querySelector('div')!.setAttribute('data-motion', 'expressive')
    await Promise.resolve()
    expect(seen).toHaveLength(4)
  })
})

describe('readDuration', () => {
  it('parses ms and s', () => {
    mockReduced(false)
    expect(readDuration(withToken('200ms'), '--transition-duration-base')).toBe(200)
    expect(readDuration(withToken('.32s'), '--transition-duration-base')).toBe(320)
  })

  it('accepts a token name without the leading dashes', () => {
    mockReduced(false)
    expect(readDuration(withToken('120ms'), 'transition-duration-base')).toBe(120)
  })

  it('returns 0 under reduced motion', () => {
    mockReduced(true)
    expect(prefersReducedMotion()).toBe(true)
    expect(readDuration(withToken('200ms'), '--transition-duration-base')).toBe(0)
  })

  it('returns 0 for a missing token', () => {
    mockReduced(false)
    expect(readDuration(withToken('200ms'), '--nope')).toBe(0)
  })
})

describe('marqueeSeconds', () => {
  it('turns a copy width and a speed in pixels a second into the seconds of one loop', () => {
    expect(marqueeSeconds(600, 60)).toBe(10)
    expect(marqueeSeconds(8282, 60)).toBe(138)
    expect(marqueeSeconds(100, 30)).toBe(3.3)
  })

  it('returns 0 for a width or speed it cannot use', () => {
    expect(marqueeSeconds(0, 60)).toBe(0)
    expect(marqueeSeconds(600, 0)).toBe(0)
    expect(marqueeSeconds(Number.NaN, 60)).toBe(0)
  })
})
