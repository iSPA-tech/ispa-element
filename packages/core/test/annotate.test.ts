import { describe, expect, it } from 'vitest'
import { ANNOTATE_MARKS, ANNOTATE_PATHS, annotateMark } from '../src/annotate.ts'

describe('ANNOTATE_PATHS', () => {
  it('has one path for each of the four marks', () => {
    expect(Object.keys(ANNOTATE_PATHS).sort()).toEqual(['box', 'circle', 'highlight', 'underline'])
    expect([...ANNOTATE_MARKS]).toEqual(['underline', 'circle', 'box', 'highlight'])
  })

  it('draws every path inside the 100 by 24 box and uses only path commands', () => {
    for (const d of Object.values(ANNOTATE_PATHS)) {
      expect(d).toMatch(/^M[\d\s.,CLSZ-]+$/)
      const numbers = d.match(/-?\d+(\.\d+)?/g)!.map(Number)
      expect(numbers.length).toBeGreaterThan(4)
      numbers.forEach((n, i) => expect(n, d).toBeLessThanOrEqual(i % 2 === 0 ? 100 : 24))
      numbers.forEach((n) => expect(n).toBeGreaterThanOrEqual(0))
    }
  })

  it('closes the highlight band so it can be filled', () => {
    expect(ANNOTATE_PATHS.highlight.trim().endsWith('Z')).toBe(true)
  })
})

describe('annotateMark', () => {
  it('returns a known mark and falls back to underline', () => {
    expect(annotateMark('circle')).toBe('circle')
    expect(annotateMark('box')).toBe('box')
    expect(annotateMark('squiggle')).toBe('underline')
    expect(annotateMark(undefined)).toBe('underline')
    expect(annotateMark('')).toBe('underline')
  })
})
