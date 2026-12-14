import Alpine from 'alpinejs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mount, flush, placeAll, stubIntersectionObserver } from './alpine.ts'

let restore = () => {}
afterEach(() => {
  restore()
  restore = () => {}
  vi.unstubAllGlobals()
  document.documentElement.lang = ''
  document.body.innerHTML = ''
})

const data = (el: Element) => Alpine.$data(el as HTMLElement) as Record<string, unknown>

describe('x-ispa-count', () => {
  it('count formats with html lang', async () => {
    document.documentElement.lang = 'vi'
    const host = await mount('<div x-data="{ n: 1234.5 }"><b x-ispa-count="n"></b></div>')
    const el = host.querySelector('b')!
    expect(el.textContent).toBe(new Intl.NumberFormat('vi').format(1234.5))
    expect(el.textContent).toBe('1.234,5')

    data(host.firstElementChild!).n = 98765
    await flush()
    expect(el.querySelector('[data-part="value"]')?.textContent ?? el.textContent).toBe('98.765')
  })

  it('keeps the text the server rendered until the value changes', async () => {
    const host = await mount('<div x-data="{ n: 1200 }"><b x-ispa-count="n">1 200 pages</b></div>')
    expect(host.querySelector('b')!.textContent).toBe('1 200 pages')
  })

  it('reads format options and the placeholder from data attributes', async () => {
    const host = await mount(`<div x-data="{ n: 0.256 }"><b x-ispa-count="n" data-format='{"style":"percent"}' data-placeholder="n/a"></b></div>`)
    const el = host.querySelector('b')!
    expect(el.textContent).toBe('26%')
    data(host.firstElementChild!).n = null
    await flush()
    expect(el.textContent).toBe('n/a')
  })

  it('counts from zero when the number scrolls into view', async () => {
    const io = stubIntersectionObserver()
    restore = placeAll(window.innerHeight + 400)
    const frames: FrameRequestCallback[] = []
    const host = await mount('<div x-data="{ n: 500 }"><b x-ispa-count="n" style="--transition-duration-base: 200ms">500</b></div>')
    const el = host.querySelector('b')!
    expect(el.textContent).toBe('500')

    // From here the test drives the frames itself.
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => frames.push(cb))
    vi.stubGlobal('cancelAnimationFrame', () => {})
    io.fire([{ target: el, isIntersecting: true, intersectionRatio: 1 }])
    const value = el.querySelector('[data-part="value"]')!
    const final = el.querySelector('[data-part="final-text"]')!
    frames.shift()!(0)
    expect(value.textContent).toBe('0')
    // While the digits move, assistive technology reads the final number.
    expect(value.getAttribute('aria-hidden')).toBe('true')
    expect(final.textContent).toBe('500')
    expect(final.hasAttribute('hidden')).toBe(false)
    frames.shift()!(100)
    expect(Number(value.textContent)).toBeGreaterThan(0)
    expect(Number(value.textContent)).toBeLessThan(500)
    frames.shift()!(200)
    expect(value.textContent).toBe('500')
    expect(value.hasAttribute('aria-hidden')).toBe(false)
    expect(final.hasAttribute('hidden')).toBe(true)
  })

  it('odometer rolls only changed digits', async () => {
    const host = await mount('<div x-data="{ n: 1290 }"><b x-ispa-count.odometer="n">1,290</b></div>')
    const el = host.querySelector('b')!
    const columns = () => Array.from(el.querySelectorAll<HTMLElement>('[data-part="digit-column"]'))
    const digits = () => columns().map((c) => (c.firstElementChild as HTMLElement).style.getPropertyValue('--d'))
    const before = columns()
    expect(digits()).toEqual(['1', '2', '9', '0'])
    expect(el.querySelector('[data-part="final-text"]')!.textContent).toBe('1,290')
    expect(el.querySelector('[data-part="value"]')!.getAttribute('aria-hidden')).toBe('true')

    data(host.firstElementChild!).n = 1390
    await flush()
    // The same column elements stay in place, so only the hundreds column has a new offset to roll to.
    expect(columns()).toEqual(before)
    expect(digits()).toEqual(['1', '3', '9', '0'])
    expect(el.querySelector('[data-part="final-text"]')!.textContent).toBe('1,390')

    data(host.firstElementChild!).n = 12390
    await flush()
    // A longer number adds a column on the left; the units column is still the units column.
    expect(columns().slice(-4)).toEqual(before)
    expect(digits()).toEqual(['1', '2', '3', '9', '0'])
  })
})
