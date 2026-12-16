import { afterEach, describe, expect, it, vi } from 'vitest'
import { isClamped, watchClamp } from '../src/clamp.ts'

afterEach(() => vi.unstubAllGlobals())

const box = (scrollHeight: number, clientHeight: number) => {
  const el = document.createElement('div')
  Object.defineProperty(el, 'scrollHeight', { value: scrollHeight, configurable: true })
  Object.defineProperty(el, 'clientHeight', { value: clientHeight, configurable: true })
  return el
}

function stubObserver() {
  const state = { fire: () => {}, observed: [] as Element[], disconnect: vi.fn() }
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(cb: () => void) {
        state.fire = cb
      }
      observe(el: Element) {
        state.observed.push(el)
      }
      disconnect = state.disconnect
    },
  )
  return state
}

describe('isClamped', () => {
  it('is true when the content is taller than the box', () => {
    expect(isClamped(box(120, 72))).toBe(true)
  })
  it('is false when the content fits, and ignores a 1px rounding difference', () => {
    expect(isClamped(box(72, 72))).toBe(false)
    expect(isClamped(box(73, 72))).toBe(false)
    expect(isClamped(box(0, 0))).toBe(false)
  })
})

describe('watchClamp', () => {
  it('reports the state at once and again when the box is resized', () => {
    const observer = stubObserver()
    const el = box(72, 72)
    const seen: boolean[] = []
    const watch = watchClamp(el, (clamped) => seen.push(clamped))
    expect(seen).toEqual([false])
    expect(observer.observed).toEqual([el])
    Object.defineProperty(el, 'scrollHeight', { value: 200, configurable: true })
    observer.fire()
    expect(seen).toEqual([false, true])
    watch.stop()
  })

  it('only reports a change', () => {
    const observer = stubObserver()
    const seen: boolean[] = []
    const watch = watchClamp(box(200, 72), (clamped) => seen.push(clamped))
    observer.fire()
    observer.fire()
    expect(seen).toEqual([true])
    watch.stop()
  })

  it('check() measures again on demand, for example after the clamp is put back', () => {
    stubObserver()
    const el = box(200, 200)
    const seen: boolean[] = []
    const watch = watchClamp(el, (clamped) => seen.push(clamped))
    Object.defineProperty(el, 'clientHeight', { value: 72, configurable: true })
    watch.check()
    expect(seen).toEqual([false, true])
    watch.stop()
  })

  it('check() reports even when the answer did not change, so a caller that ignored a reading is told again', () => {
    stubObserver()
    const seen: boolean[] = []
    const watch = watchClamp(box(72, 72), (clamped) => seen.push(clamped))
    watch.check()
    expect(seen).toEqual([false, false])
    watch.stop()
  })

  it('measures again when the fonts have loaded', async () => {
    stubObserver()
    let loaded: () => void = () => {}
    Object.defineProperty(document, 'fonts', { value: { ready: new Promise<void>((r) => (loaded = r)) }, configurable: true })
    const el = box(72, 72)
    const seen: boolean[] = []
    const watch = watchClamp(el, (clamped) => seen.push(clamped))
    Object.defineProperty(el, 'scrollHeight', { value: 150, configurable: true })
    loaded()
    await Promise.resolve()
    await Promise.resolve()
    expect(seen).toEqual([false, true])
    watch.stop()
    Object.defineProperty(document, 'fonts', { value: undefined, configurable: true })
  })

  it('stop() disconnects and silences later checks', () => {
    const observer = stubObserver()
    const seen: boolean[] = []
    const watch = watchClamp(box(72, 72), (clamped) => seen.push(clamped))
    watch.stop()
    watch.check()
    expect(observer.disconnect).toHaveBeenCalled()
    expect(seen).toEqual([false])
  })

  it('works without ResizeObserver: one measurement and a manual check()', () => {
    vi.stubGlobal('ResizeObserver', undefined)
    const seen: boolean[] = []
    const watch = watchClamp(box(200, 72), (clamped) => seen.push(clamped))
    expect(seen).toEqual([true])
    watch.stop()
  })
})
