import { afterEach, describe, expect, it, vi } from 'vitest'
import { moveItem, pointerTarget, slideOffset, sortableIdle, sortableKeys, startPointerSort, type SortableState } from '../src/sortable-list.ts'

describe('moveItem', () => {
  const list = ['a', 'b', 'c', 'd']
  it('moves down and up', () => {
    expect(moveItem(list, 0, 2)).toEqual(['b', 'c', 'a', 'd'])
    expect(moveItem(list, 3, 1)).toEqual(['a', 'd', 'b', 'c'])
  })
  it('handles the edges', () => {
    expect(moveItem(list, 0, 3)).toEqual(['b', 'c', 'd', 'a'])
    expect(moveItem(list, 3, 0)).toEqual(['d', 'a', 'b', 'c'])
    expect(moveItem(list, 2, 99)).toEqual(['a', 'b', 'd', 'c'])
    expect(moveItem(list, -4, 1)).toEqual(['b', 'a', 'c', 'd'])
  })
  it('returns a copy and leaves the list alone when the index stays', () => {
    const same = moveItem(list, 1, 1)
    expect(same).toEqual(list)
    expect(same).not.toBe(list)
    expect(list).toEqual(['a', 'b', 'c', 'd'])
    expect(moveItem([], 0, 1)).toEqual([])
  })
})

describe('sortableKeys', () => {
  const press = (state: SortableState, key: string, total = 4, at?: number) => sortableKeys(state, key, total, at)

  it('picks up with Space or Enter at the place of the handle', () => {
    for (const key of [' ', 'Enter']) {
      const step = press(sortableIdle(), key, 4, 2)
      expect(step).toEqual({ state: { held: true, from: 2, index: 2 }, note: 'picked', handled: true, commit: null })
    }
  })

  it('ignores other keys while nothing is held', () => {
    for (const key of ['ArrowDown', 'Escape', 'Tab', 'a']) expect(press(sortableIdle(), key).handled).toBe(false)
    expect(press(sortableIdle(), ' ', 0).handled).toBe(false)
  })

  it('runs the whole sequence: pick up, move, move, drop', () => {
    let step = press(sortableIdle(), ' ', 4, 0)
    step = press(step.state, 'ArrowDown')
    expect(step).toMatchObject({ note: 'moved', handled: true, commit: null, state: { held: true, from: 0, index: 1 } })
    step = press(step.state, 'ArrowDown')
    expect(step.state.index).toBe(2)
    step = press(step.state, 'ArrowUp')
    expect(step.state.index).toBe(1)
    step = press(step.state, 'Enter')
    expect(step).toEqual({ state: { held: false, from: 1, index: 1 }, note: 'dropped', handled: true, commit: { from: 0, to: 1 } })
  })

  it('stays in the list at the edges and announces again', () => {
    const top = press({ held: true, from: 0, index: 0 }, 'ArrowUp')
    expect(top).toMatchObject({ note: 'moved', state: { index: 0 } })
    const bottom = press({ held: true, from: 3, index: 3 }, 'ArrowDown')
    expect(bottom.state.index).toBe(3)
  })

  it('Home and End jump to the first and last place', () => {
    expect(press({ held: true, from: 2, index: 2 }, 'Home').state.index).toBe(0)
    expect(press({ held: true, from: 1, index: 1 }, 'End').state.index).toBe(3)
  })

  it('Escape puts the item back and commits nothing', () => {
    const step = press({ held: true, from: 1, index: 3 }, 'Escape')
    expect(step).toEqual({ state: { held: false, from: 1, index: 1 }, note: 'cancelled', handled: true, commit: null })
  })

  it('Tab drops first and is left to the browser', () => {
    const step = press({ held: true, from: 1, index: 3 }, 'Tab')
    expect(step).toMatchObject({ note: 'dropped', handled: false, commit: { from: 1, to: 3 }, state: { held: false } })
  })

  it('a drop where it started commits nothing', () => {
    expect(press({ held: true, from: 2, index: 2 }, ' ')).toMatchObject({ note: 'dropped', commit: null })
  })

  it('leaves unknown keys to the browser while held', () => {
    expect(press({ held: true, from: 0, index: 1 }, 'a').handled).toBe(false)
  })
})

describe('pointer math', () => {
  const mids = [10, 30, 50, 70]
  it('pointerTarget counts the other items above the middle of the dragged one', () => {
    expect(pointerTarget(0, 10, mids)).toBe(0)
    expect(pointerTarget(0, 55, mids)).toBe(2)
    expect(pointerTarget(0, 500, mids)).toBe(3)
    expect(pointerTarget(3, -5, mids)).toBe(0)
    expect(pointerTarget(3, 40, mids)).toBe(2)
  })
  it('slideOffset makes room for the dragged item', () => {
    expect([0, 1, 2, 3].map((i) => slideOffset(i, 0, 2, 20))).toEqual([0, -20, -20, 0])
    expect([0, 1, 2, 3].map((i) => slideOffset(i, 3, 1, 20))).toEqual([0, 20, 20, 0])
    expect([0, 1, 2, 3].map((i) => slideOffset(i, 2, 2, 20))).toEqual([0, 0, 0, 0])
  })
})

describe('startPointerSort', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  function setup() {
    const list = document.createElement('ul')
    document.body.append(list)
    const items = [0, 1, 2].map((i) => {
      const li = document.createElement('li')
      li.innerHTML = '<button>handle</button>'
      li.getBoundingClientRect = () => ({ top: i * 40, height: 40, bottom: i * 40 + 40, left: 0, right: 100, width: 100, x: 0, y: i * 40, toJSON() {} }) as DOMRect
      list.append(li)
      return li
    })
    const handle = items[0]!.querySelector('button')!
    handle.setPointerCapture = vi.fn()
    handle.releasePointerCapture = vi.fn()
    const at = (type: string, clientY: number) => {
      const e = new Event(type, { bubbles: true }) as Event & { pointerId: number; clientY: number }
      e.pointerId = 1
      e.clientY = clientY
      return e
    }
    return { list, items, handle, at }
  }
  const down = (clientY: number) => ({ pointerId: 1, clientY, button: 0, pointerType: 'touch' }) as PointerEvent

  it('captures the pointer, follows it and reports the drop once', () => {
    const { list, items, handle, at } = setup()
    const onEnd = vi.fn()
    startPointerSort({ list, item: items[0]!, handle, event: down(20), onEnd })
    expect(handle.setPointerCapture).toHaveBeenCalledWith(1)
    expect(items[0]!.dataset.dragging).toBe('true')
    handle.dispatchEvent(at('pointermove', 70))
    expect(items[0]!.style.translate).toBe('0 50px')
    expect(items[1]!.style.translate).toBe('0 -40px')
    expect(onEnd).not.toHaveBeenCalled()
    handle.dispatchEvent(at('pointerup', 70))
    handle.dispatchEvent(at('lostpointercapture', 70))
    expect(onEnd).toHaveBeenCalledTimes(1)
    expect(onEnd).toHaveBeenCalledWith({ from: 0, to: 1 }, false)
    expect(items[0]!.dataset.dragging).toBeUndefined()
    expect(items.map((li) => li.style.translate)).toEqual(['', '', ''])
  })

  it('reports null when it ends where it started, on cancel and on Escape', () => {
    const a = setup()
    const first = vi.fn()
    startPointerSort({ list: a.list, item: a.items[0]!, handle: a.handle, event: down(20), onEnd: first })
    a.handle.dispatchEvent(a.at('pointerup', 22))
    expect(first).toHaveBeenCalledWith(null, true)

    const b = setup()
    const second = vi.fn()
    startPointerSort({ list: b.list, item: b.items[0]!, handle: b.handle, event: down(20), onEnd: second })
    b.handle.dispatchEvent(b.at('pointermove', 90))
    b.handle.dispatchEvent(b.at('pointercancel', 90))
    expect(second).toHaveBeenCalledWith(null, false)

    const c = setup()
    const third = vi.fn()
    startPointerSort({ list: c.list, item: c.items[0]!, handle: c.handle, event: down(20), onEnd: third })
    c.handle.dispatchEvent(c.at('pointermove', 90))
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    expect(third).toHaveBeenCalledWith(null, false)
  })

  it('ignores a secondary mouse button', () => {
    const { list, items, handle } = setup()
    const onEnd = vi.fn()
    expect(startPointerSort({ list, item: items[0]!, handle, event: { pointerId: 1, clientY: 0, button: 2, pointerType: 'mouse' } as PointerEvent, onEnd })).toBeNull()
  })
})

describe("sortableKeys 'Click' (a handle activated with no movement)", () => {
  it('picks up, then drops at the handle that is pressed next', () => {
    const picked = sortableKeys(sortableIdle(), 'Click', 3, 0)
    expect(picked.note).toBe('picked')
    const dropped = sortableKeys(picked.state, 'Click', 3, 2)
    expect(dropped).toMatchObject({ note: 'dropped', state: { held: false, index: 2 }, commit: { from: 0, to: 2 } })
    expect(sortableKeys(picked.state, 'Click', 3, 0).commit).toBeNull()
  })
})
