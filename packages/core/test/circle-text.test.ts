import { describe, expect, it } from 'vitest'
import { CIRCLE_PATH, CIRCLE_SPEEDS, circleLayout, circleSpeed } from '../src/circle-text.ts'

describe('circleLayout', () => {
  it('lays text on a circle of radius 38 and gives the ring length', () => {
    expect(CIRCLE_PATH).toBe('M12 50 a38 38 0 1 1 76 0 a38 38 0 1 1 -76 0')
    expect(circleLayout('x').circumference).toBeCloseTo(238.76, 2)
  })

  it('repeats a short text so the ring is full, with a dot between the copies', () => {
    const layout = circleLayout('New')
    expect(layout.ring).toBe('New • '.repeat(layout.copies))
    expect(layout.copies).toBeGreaterThan(1)
    expect(layout.fontSize).toBe(11)
  })

  it('writes a long text once and shrinks the letters so it fits', () => {
    const layout = circleLayout('Free delivery on every order placed this week')
    expect(layout.copies).toBe(1)
    expect(layout.fontSize).toBeLessThan(11)
    expect(layout.fontSize).toBeGreaterThan(0)
    // The letters, at 0.7 of their size each, never need more than the ring.
    expect(Array.from(layout.ring).length * layout.fontSize * 0.7).toBeLessThanOrEqual(layout.circumference + 0.01)
  })

  it('gives the numbers the Blade view is tested against', () => {
    expect(circleLayout('New')).toMatchObject({ copies: 5, fontSize: 11, circumference: 238.76 })
    expect(circleLayout('Free delivery on every order placed this week')).toMatchObject({ copies: 1, fontSize: 7.1 })
  })

  it('collapses white space and counts letters, not code units', () => {
    expect(circleLayout('  a   b  ').ring.startsWith('a b • ')).toBe(true)
    expect(circleLayout('Đào tạo').copies).toBe(circleLayout('Dao tao').copies)
  })

  it('gives an empty ring for an empty text', () => {
    expect(circleLayout('   ')).toMatchObject({ ring: '', copies: 0 })
  })

  it('never needs more than the ring, at any length', () => {
    for (const text of ['a', 'New', 'Open today', 'Free delivery on every order', 'x'.repeat(200)]) {
      const layout = circleLayout(text)
      expect(Array.from(layout.ring).length * layout.fontSize * 0.7).toBeLessThanOrEqual(layout.circumference + 0.01)
    }
    expect(circleLayout('a').copies).toBe(7)
  })
})

describe('circleSpeed', () => {
  it('knows none, slow and normal, and falls back to slow', () => {
    expect([...CIRCLE_SPEEDS]).toEqual(['none', 'slow', 'normal'])
    expect(circleSpeed('normal')).toBe('normal')
    expect(circleSpeed('none')).toBe('none')
    expect(circleSpeed('fast')).toBe('slow')
    expect(circleSpeed(undefined)).toBe('slow')
  })
})
