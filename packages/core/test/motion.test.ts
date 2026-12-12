import { afterEach, describe, expect, it, vi } from 'vitest'
import { prefersReducedMotion, readDuration } from '../src/index.ts'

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
