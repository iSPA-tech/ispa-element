import { afterEach, describe, expect, it, vi } from 'vitest'
import { anchorTo } from '../src/index.ts'

// jsdom has no layout: the viewport and both rectangles are given by hand.
function layout(trigger: { top: number; left: number }, floating: { width: number; height: number }) {
  Object.defineProperty(document.documentElement, 'clientWidth', { value: 1000, configurable: true })
  Object.defineProperty(document.documentElement, 'clientHeight', { value: 600, configurable: true })
  const rect = (left: number, top: number, width: number, height: number) => ({ left, top, width, height, right: left + width, bottom: top + height, x: left, y: top, toJSON: () => ({}) })
  const t = document.createElement('button')
  t.getBoundingClientRect = () => rect(trigger.left, trigger.top, 80, 30)
  const f = document.createElement('div')
  f.getBoundingClientRect = () => rect(0, 0, floating.width, floating.height)
  Object.defineProperty(f, 'offsetWidth', { value: floating.width })
  Object.defineProperty(f, 'offsetHeight', { value: floating.height })
  document.body.append(t, f)
  return { t, f }
}
const settled = () => new Promise((resolve) => setTimeout(resolve, 20))

afterEach(() => {
  document.body.innerHTML = ''
  vi.unstubAllGlobals()
})

describe('anchorTo', () => {
  it('places the floating element beside the trigger, with the gap asked for', async () => {
    const { t, f } = layout({ top: 300, left: 400 }, { width: 120, height: 40 })
    const stop = anchorTo(t, f, { placement: 'top', offset: 8 })
    await settled()
    expect(f.dataset.placement).toBe('top')
    // Centred over the 80px trigger, 8px above it.
    expect(f.style.left).toBe('380px')
    expect(f.style.top).toBe('252px')
    expect(f.style.position).toBe('fixed')
    stop()
  })

  it('writes the position as important, so a page built with Tailwind important mode cannot pin it to 0,0', async () => {
    // base-admin and the client sites compile Tailwind with `important`: `.top-0 { top: 0 !important }` beats a
    // plain inline style, and the popconfirm opened at the top-left corner of the page.
    const { t, f } = layout({ top: 300, left: 400 }, { width: 120, height: 40 })
    const stop = anchorTo(t, f, { placement: 'top', offset: 8 })
    await settled()
    // jsdom drops the priority of `position`; browsers keep it, and `fixed` is the value the panel class sets anyway.
    for (const property of ['left', 'top']) expect(f.style.getPropertyPriority(property)).toBe('important')
    expect(f.style.left).toBe('380px')
    stop()
  })

  it('with fitHeight, gives the height left beside the trigger, for a long menu to scroll in', async () => {
    const { t, f } = layout({ top: 500, left: 400 }, { width: 120, height: 900 })
    const stop = anchorTo(t, f, { placement: 'bottom', offset: 4, fitHeight: true })
    await settled()
    const height = parseFloat(f.style.getPropertyValue('--ispa-available-height'))
    expect(height).toBeGreaterThan(0)
    expect(height).toBeLessThan(600)
    stop()
  })

  it('flips placement at viewport edge', async () => {
    // 5px from the top: a 40px tooltip does not fit above, so it goes below.
    const { t, f } = layout({ top: 5, left: 400 }, { width: 120, height: 40 })
    const stop = anchorTo(t, f, { placement: 'top' })
    await settled()
    expect(f.dataset.placement).toBe('bottom')
    expect(parseFloat(f.style.top)).toBeGreaterThan(35)
    stop()
  })

  it('keeps the floating element inside the viewport sideways', async () => {
    const { t, f } = layout({ top: 300, left: 2 }, { width: 200, height: 40 })
    const stop = anchorTo(t, f, { placement: 'bottom' })
    await settled()
    expect(parseFloat(f.style.left)).toBeGreaterThanOrEqual(8)
    stop()
  })

  it('takes the 0.x names of the twelve placements', async () => {
    const { t, f } = layout({ top: 300, left: 400 }, { width: 120, height: 40 })
    const stop = anchorTo(t, f, { placement: 'bottomLeft' })
    await settled()
    expect(f.dataset.placement).toBe('bottom-start')
    expect(f.style.left).toBe('400px')
    stop()
  })

  it('stops following the trigger after cleanup', async () => {
    const disconnect = vi.fn()
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        unobserve() {}
        disconnect = disconnect
      },
    )
    const { t, f } = layout({ top: 300, left: 400 }, { width: 120, height: 40 })
    const stop = anchorTo(t, f, { placement: 'top' })
    await settled()
    stop()
    expect(disconnect).toHaveBeenCalled()
    const before = f.style.top
    t.getBoundingClientRect = () => ({ left: 0, top: 500, width: 80, height: 30, right: 80, bottom: 530, x: 0, y: 500, toJSON: () => ({}) })
    window.dispatchEvent(new Event('resize'))
    await settled()
    expect(f.style.top).toBe(before)
  })
})
