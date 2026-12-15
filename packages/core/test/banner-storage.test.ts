import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { dismiss, isDismissed, reset } from '../src/banner-storage.ts'

beforeEach(() => localStorage.clear())
afterEach(() => vi.restoreAllMocks())

const DAY = 24 * 60 * 60 * 1000

describe('banner storage', () => {
  it('is not dismissed by default', () => {
    expect(isDismissed('promo')).toBe(false)
  })

  it('dismiss with 0 days persists for a year', () => {
    dismiss('promo', 0, 1000)
    expect(isDismissed('promo', 1000 + 364 * DAY)).toBe(true)
    expect(isDismissed('promo', 1000 + 366 * DAY)).toBe(false)
  })

  it('dismiss with 1 day expires after 24h', () => {
    dismiss('promo', 1, 5000)
    expect(isDismissed('promo', 5000 + DAY - 1)).toBe(true)
    expect(isDismissed('promo', 5000 + DAY)).toBe(false)
  })

  it('keys are independent', () => {
    dismiss('a', 1, 0)
    expect(isDismissed('b', 0)).toBe(false)
  })

  it('throws in localStorage are swallowed and isDismissed is false', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('full')
    })
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    expect(isDismissed('promo')).toBe(false)
    expect(() => dismiss('promo', 1)).not.toThrow()
    expect(() => reset('promo')).not.toThrow()
  })

  it('a damaged stored value counts as not dismissed', () => {
    localStorage.setItem('ispa-banner:promo', 'not a number')
    expect(isDismissed('promo')).toBe(false)
  })

  it('reset clears', () => {
    dismiss('promo', 0, 0)
    reset('promo')
    expect(isDismissed('promo', 1)).toBe(false)
  })
})
