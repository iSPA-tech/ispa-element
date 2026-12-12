import { describe, expect, it } from 'vitest'
import { rovingKeys } from '../src/index.ts'

const key = (k: string) => new KeyboardEvent('keydown', { key: k })

describe('rovingKeys', () => {
  it('rovingKeys wraps', () => {
    expect(rovingKeys(key('ArrowRight'), 2, 3)).toBe(0)
    expect(rovingKeys(key('ArrowDown'), 2, 3)).toBe(0)
    expect(rovingKeys(key('ArrowLeft'), 0, 3)).toBe(2)
    expect(rovingKeys(key('ArrowUp'), 0, 3)).toBe(2)
    // Inside the range it simply steps.
    expect(rovingKeys(key('ArrowRight'), 0, 3)).toBe(1)
    expect(rovingKeys(key('ArrowLeft'), 2, 3)).toBe(1)
  })

  it('stops at the ends when wrapping is off', () => {
    expect(rovingKeys(key('ArrowRight'), 2, 3, false)).toBe(2)
    expect(rovingKeys(key('ArrowLeft'), 0, 3, false)).toBe(0)
    expect(rovingKeys(key('ArrowRight'), 1, 3, false)).toBe(2)
  })

  it('rovingKeys skips nothing at Home/End', () => {
    for (const from of [0, 1, 4]) {
      expect(rovingKeys(key('Home'), from, 5)).toBe(0)
      expect(rovingKeys(key('End'), from, 5)).toBe(4)
    }
    expect(rovingKeys(key('Home'), 3, 5, false)).toBe(0)
    expect(rovingKeys(key('End'), 1, 5, false)).toBe(4)
  })

  it('returns null for other keys and for an empty set', () => {
    for (const k of ['Enter', ' ', 'Tab', 'a', 'Escape', 'PageDown']) expect(rovingKeys(key(k), 1, 3)).toBeNull()
    expect(rovingKeys(key('ArrowRight'), 0, 0)).toBeNull()
  })
})
