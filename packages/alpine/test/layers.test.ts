import { afterEach, describe, expect, it, vi } from 'vitest'
import { isTopmost, onEscape, openLayer } from '../src/layers.ts'

const press = (key = 'Escape') => document.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))

describe('layers', () => {
  const cleanup: Array<() => void> = []
  afterEach(() => cleanup.splice(0).forEach((fn) => fn()))

  it('the last layer opened is the topmost, and it is the first back when one closes', () => {
    const a = document.createElement('div')
    const b = document.createElement('div')
    cleanup.push(openLayer(a))
    const closeB = openLayer(b)
    cleanup.push(closeB)
    expect(isTopmost(b)).toBe(true)
    expect(isTopmost(a)).toBe(false)
    closeB()
    expect(isTopmost(a)).toBe(true)
  })

  it('Escape closes only the topmost layer', () => {
    const lower = vi.fn()
    const upper = vi.fn()
    const a = document.createElement('div')
    const b = document.createElement('div')
    cleanup.push(openLayer(a), onEscape(a, lower))
    cleanup.push(openLayer(b), onEscape(b, upper))
    press()
    expect(upper).toHaveBeenCalledTimes(1)
    expect(lower).not.toHaveBeenCalled()
  })

  it('after the topmost closes, Escape reaches the one below, and other keys do nothing', () => {
    const lower = vi.fn()
    const a = document.createElement('div')
    const b = document.createElement('div')
    cleanup.push(openLayer(a), onEscape(a, lower))
    const closeB = openLayer(b)
    closeB()
    press('Enter')
    expect(lower).not.toHaveBeenCalled()
    press()
    expect(lower).toHaveBeenCalledTimes(1)
  })
})
