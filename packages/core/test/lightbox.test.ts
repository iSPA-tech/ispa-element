import { describe, expect, it } from 'vitest'
import { nextZoom, swipeDirection, wrapIndex } from '../src/lightbox.ts'

describe('wrapIndex', () => {
  it('wraps both ways', () => {
    expect(wrapIndex(3, 3)).toBe(0)
    expect(wrapIndex(-1, 3)).toBe(2)
    expect(wrapIndex(1, 3)).toBe(1)
    expect(wrapIndex(-4, 3)).toBe(2)
  })
  it('an empty list gives 0', () => {
    expect(wrapIndex(5, 0)).toBe(0)
  })
})

describe('nextZoom', () => {
  it('toggles between 1 and 2', () => {
    expect(nextZoom(1)).toBe(2)
    expect(nextZoom(2)).toBe(1)
    expect(nextZoom(1.5)).toBe(1)
  })
})

describe('swipeDirection', () => {
  it('needs horizontal dominance and the threshold', () => {
    expect(swipeDirection(-80, 5)).toBe(1)
    expect(swipeDirection(80, 5)).toBe(-1)
    expect(swipeDirection(30, 0)).toBe(0)
    expect(swipeDirection(60, 70)).toBe(0)
    expect(swipeDirection(-20, 0, 10)).toBe(1)
  })
})
