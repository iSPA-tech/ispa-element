import { afterEach, describe, expect, it, vi } from 'vitest'
import { createListbox } from '../src/index.ts'

const key = (k: string) => new KeyboardEvent('keydown', { key: k, cancelable: true })
const LABELS = ['Apple', 'Apricot', 'Banana', 'Blueberry', 'Cherry']

function make(overrides: Partial<Parameters<typeof createListbox>[0]> = {}) {
  const onSelect = vi.fn()
  const listbox = createListbox({ count: () => LABELS.length, onSelect, label: (i) => LABELS[i]!, ...overrides })
  return { listbox, onSelect }
}

afterEach(() => vi.useRealTimers())

describe('createListbox', () => {
  it('starts with no active option and moves by keys, wrapping at the ends', () => {
    const { listbox } = make()
    expect(listbox.active).toBe(-1)
    expect(listbox.onKeydown(key('ArrowDown'))).toBe(true)
    expect(listbox.active).toBe(0)
    listbox.onKeydown(key('ArrowDown'))
    expect(listbox.active).toBe(1)
    listbox.onKeydown(key('ArrowUp'))
    listbox.onKeydown(key('ArrowUp'))
    expect(listbox.active).toBe(4)
    listbox.onKeydown(key('ArrowDown'))
    expect(listbox.active).toBe(0)
    listbox.onKeydown(key('End'))
    expect(listbox.active).toBe(4)
    listbox.onKeydown(key('Home'))
    expect(listbox.active).toBe(0)
    // A key it does not know is left to the caller.
    expect(listbox.onKeydown(key('a'))).toBe(false)
  })

  it('skips disabled options and selects the active one on Enter', () => {
    const { listbox, onSelect } = make({ isDisabled: (i) => i === 1 || i === 4 })
    listbox.setActive(0)
    listbox.onKeydown(key('ArrowDown'))
    expect(listbox.active).toBe(2)
    listbox.onKeydown(key('End'))
    expect(listbox.active).toBe(3)
    listbox.onKeydown(key('ArrowDown'))
    expect(listbox.active).toBe(0)
    // A disabled option cannot be made active or selected.
    listbox.setActive(1)
    expect(listbox.active).toBe(0)
    expect(listbox.onKeydown(key('Enter'))).toBe(true)
    expect(onSelect).toHaveBeenCalledWith(0)
    // Enter with nothing active is not handled.
    listbox.reset()
    expect(listbox.onKeydown(key('Enter'))).toBe(false)
    // Every option disabled: nothing becomes active.
    const none = make({ isDisabled: () => true }).listbox
    none.onKeydown(key('ArrowDown'))
    expect(none.active).toBe(-1)
  })

  it('type-ahead goes to the next option that starts with what was typed', () => {
    vi.useFakeTimers()
    const { listbox } = make()
    expect(listbox.typeahead('b')).toBe(2)
    // Typed quickly, the letters add up: "bl" is Blueberry.
    expect(listbox.typeahead('l')).toBe(3)
    // After a pause the search starts again; the same letter cycles through its matches.
    vi.advanceTimersByTime(600)
    expect(listbox.typeahead('a')).toBe(0)
    vi.advanceTimersByTime(600)
    expect(listbox.typeahead('a')).toBe(1)
    vi.advanceTimersByTime(600)
    expect(listbox.typeahead('a')).toBe(0)
    // No match leaves the active option where it was.
    vi.advanceTimersByTime(600)
    expect(listbox.typeahead('z')).toBe(0)
    // Case and accents do not matter.
    const vi_ = createListbox({ count: () => 2, onSelect: () => {}, label: (i) => ['Đà Nẵng', 'Huế'][i]! })
    expect(vi_.typeahead('d')).toBe(0)
  })

  it('virtual window: the rows around the scroll position, never more than windowSize', () => {
    const big = createListbox({ count: () => 2000, onSelect: () => {}, windowSize: 30 })
    // At the top: rows 0 to 29; the rest is one spacer below.
    expect(big.window(0, 256, 32)).toEqual({ start: 0, end: 30, before: 0, after: (2000 - 30) * 32 })
    // In the middle: the 8 visible rows sit in the middle of the 30.
    const mid = big.window(32 * 1000, 256, 32)
    expect(mid.end - mid.start).toBe(30)
    expect(mid.start).toBeLessThanOrEqual(1000)
    expect(mid.end).toBeGreaterThanOrEqual(1008)
    expect(mid.before).toBe(mid.start * 32)
    expect(mid.before + 30 * 32 + mid.after).toBe(2000 * 32)
    // At the bottom the window ends at the last row.
    expect(big.window(2000 * 32, 256, 32)).toMatchObject({ start: 1970, end: 2000, after: 0 })
    // A short list is rendered whole.
    expect(make().listbox.window(0, 256, 32)).toEqual({ start: 0, end: 5, before: 0, after: 0 })
  })

  it('says where to scroll so the active option is in view', () => {
    const big = createListbox({ count: () => 100, onSelect: () => {} })
    big.setActive(3)
    expect(big.scrollFor(0, 256, 32)).toBeNull()
    big.setActive(20)
    // Below the viewport: scroll until it is the last visible row.
    expect(big.scrollFor(0, 256, 32)).toBe(21 * 32 - 256)
    big.setActive(2)
    // Above the viewport: scroll until it is the first.
    expect(big.scrollFor(640, 256, 32)).toBe(64)
  })

  it('tells subscribers when the active option changes, and PageDown and PageUp jump by a page', () => {
    const { listbox } = make({ count: () => 50, label: undefined })
    const seen: number[] = []
    const stop = listbox.subscribe((active) => seen.push(active))
    listbox.onKeydown(key('ArrowDown'))
    listbox.onKeydown(key('PageDown'))
    listbox.onKeydown(key('PageUp'))
    expect(seen).toEqual([0, 10, 0])
    stop()
    listbox.onKeydown(key('ArrowDown'))
    expect(seen).toHaveLength(3)
    // Setting the same option again is not a change.
    listbox.subscribe((active) => seen.push(active))
    listbox.setActive(listbox.active)
    expect(seen).toHaveLength(3)
  })

  it('uses up the Enter that chooses, and leaves an Enter with nothing active to the page', () => {
    const { listbox, onSelect } = make()
    const idle = key('Enter')
    expect(listbox.onKeydown(idle)).toBe(false)
    expect(idle.defaultPrevented).toBe(false)
    listbox.setActive(2)
    const choosing = key('Enter')
    expect(listbox.onKeydown(choosing)).toBe(true)
    expect(choosing.defaultPrevented).toBe(true)
    expect(onSelect).toHaveBeenCalledExactlyOnceWith(2)
  })
})
