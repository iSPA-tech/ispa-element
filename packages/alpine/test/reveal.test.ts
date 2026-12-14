import { afterEach, describe, expect, it, vi } from 'vitest'
import { mount, flush, placeAll, reducedMotion, stubIntersectionObserver } from './alpine.ts'

let restore = () => {}
afterEach(() => {
  restore()
  restore = () => {}
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

describe('x-ispa-reveal', () => {
  it('reveals elements visible at init', async () => {
    const io = stubIntersectionObserver()
    restore = placeAll(40)
    const host = await mount('<section x-data x-ispa-reveal>Hello</section>')
    const el = host.firstElementChild!
    // On screen at the start: shown, and never put into the hidden state.
    expect(el.hasAttribute('data-revealed')).toBe(true)
    expect(el.hasAttribute('data-reveal')).toBe(false)
    expect(io.observed).toEqual([])
  })

  it('arms an element below the fold and reveals it when it scrolls into view', async () => {
    const io = stubIntersectionObserver()
    restore = placeAll(window.innerHeight + 400)
    const host = await mount('<section x-data x-ispa-reveal>Hello</section>')
    const el = host.firstElementChild!
    expect(el.getAttribute('data-reveal')).toBe('pending')
    expect(el.hasAttribute('data-revealed')).toBe(false)

    io.fire([{ target: el, isIntersecting: true, intersectionRatio: 0.3 }])
    expect(el.hasAttribute('data-reveal')).toBe(false)
    expect(el.hasAttribute('data-revealed')).toBe(true)
  })

  it('reduced motion shows final state', async () => {
    const io = stubIntersectionObserver()
    reducedMotion()
    restore = placeAll(window.innerHeight + 400)
    const host = await mount('<section x-data x-ispa-reveal>Hello</section><b x-data="{ n: 1200 }" x-ispa-count="n">1,200</b>')
    const [section, count] = Array.from(host.children) as HTMLElement[]
    expect(section!.hasAttribute('data-revealed')).toBe(true)
    expect(section!.hasAttribute('data-reveal')).toBe(false)
    // The number is the final one, and no entrance count is waiting for a scroll.
    expect(count!.textContent).toBe('1,200')
    expect(io.observed).toEqual([])
  })

  it('reads a threshold from the expression', async () => {
    const io = stubIntersectionObserver()
    restore = placeAll(window.innerHeight + 400)
    const host = await mount('<section x-data x-ispa-reveal="0.5">Hello</section>')
    const el = host.firstElementChild!
    io.fire([{ target: el, isIntersecting: true, intersectionRatio: 0.2, intersectionRect: { height: 20 } as DOMRectReadOnly, rootBounds: { height: 800 } as DOMRectReadOnly }])
    expect(el.hasAttribute('data-revealed')).toBe(false)
    io.fire([{ target: el, isIntersecting: true, intersectionRatio: 0.6 }])
    expect(el.hasAttribute('data-revealed')).toBe(true)
  })

  it('destroy disconnects observers', async () => {
    const io = stubIntersectionObserver()
    const resizeDisconnect = vi.fn()
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        disconnect = resizeDisconnect
      },
    )
    restore = placeAll(window.innerHeight + 400)
    const host = await mount(`
      <section x-data x-ispa-reveal>Hello</section>
      <div x-data="ispaSegmented({ value: 'a', values: ['a', 'b'] })" role="radiogroup">
        <span data-part="indicator" hidden></span>
        <button type="button" role="radio" aria-checked="true">A</button>
        <button type="button" role="radio" aria-checked="false">B</button>
      </div>`)
    expect(io.observed).toHaveLength(1)
    host.remove()
    await flush()
    expect(io.disconnect).toHaveBeenCalledOnce()
    expect(resizeDisconnect).toHaveBeenCalledOnce()
  })
})
