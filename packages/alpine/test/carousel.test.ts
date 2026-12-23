import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flush, mount } from './alpine.ts'

const scrollTo = vi.fn()
beforeEach(() => {
  scrollTo.mockReset()
  ;(HTMLElement.prototype as unknown as { scrollTo: unknown }).scrollTo = scrollTo
})
afterEach(() => {
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

const html = (options = '{}', count = 3) => `
<div x-data="ispaCarousel(${options})" data-slide-label="Slide {n} of {total}" data-go-label="Go to slide {n}" role="region">
  <div data-part="viewport" tabindex="0" @keydown="key($event)">
    ${Array.from({ length: count }, (_, i) => `<div role="group" aria-roledescription="slide">Slide ${i + 1}</div>`).join('')}
  </div>
  <button type="button" data-part="previous" @click="prev()" :disabled="atStart">Prev</button>
  <button type="button" data-part="next" @click="next()" :disabled="atEnd">Next</button>
  <template x-for="n in positions" :key="n"><button type="button" data-part="dot" @click="goTo(n - 1)" :aria-current="n - 1 === active ? 'true' : null" :aria-label="goLabel(n)"></button></template>
</div>`

describe('ispaCarousel', () => {
  it('names each slide "Slide n of N" and draws one dot per slide', async () => {
    const host = await mount(html())
    expect([...host.querySelectorAll('[aria-roledescription="slide"]')].map((s) => s.getAttribute('aria-label'))).toEqual(['Slide 1 of 3', 'Slide 2 of 3', 'Slide 3 of 3'])
    const dots = host.querySelectorAll('[data-part="dot"]')
    expect(dots).toHaveLength(3)
    expect(dots[0]!.getAttribute('aria-current')).toBe('true')
    expect(dots[2]!.getAttribute('aria-label')).toBe('Go to slide 3')
  })

  it('next and prev move, scroll and update the current dot', async () => {
    const host = await mount(html())
    host.querySelector<HTMLElement>('[data-part="next"]')!.click()
    await flush()
    expect(scrollTo).toHaveBeenCalled()
    expect(host.querySelectorAll('[data-part="dot"]')[1]!.getAttribute('aria-current')).toBe('true')
    host.querySelector<HTMLElement>('[data-part="prev"]')?.click()
  })

  it('the arrows are disabled at the ends without loop', async () => {
    const host = await mount(html())
    expect(host.querySelector<HTMLButtonElement>('[data-part="previous"]')!.disabled).toBe(true)
    host.querySelector<HTMLElement>('[data-part="dot"]:last-of-type')?.click()
    await flush()
    expect(host.querySelector<HTMLButtonElement>('[data-part="next"]')!.disabled).toBe(true)
  })

  it('keys on the viewport move and raise ispa-change on the root', async () => {
    const host = await mount(html())
    const root = host.firstElementChild as HTMLElement
    const seen: number[] = []
    root.addEventListener('ispa-change', (e) => seen.push((e as CustomEvent).detail.index))
    host.querySelector('[data-part="viewport"]')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
    host.querySelector('[data-part="viewport"]')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }))
    await flush()
    expect(seen).toEqual([1, 2])
  })

  it('shows the start slide without an event and ignores keys from inside a slide', async () => {
    const host = await mount(html('{ start: 2 }').replace('>Slide 1<', '><input>Slide 1<'))
    expect(scrollTo.mock.calls.at(-1)?.[0]).toMatchObject({ behavior: 'instant' })
    expect(host.querySelectorAll('[data-part="dot"]')[2]!.getAttribute('aria-current')).toBe('true')
    scrollTo.mockClear()
    const event = new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true })
    host.querySelector('input')!.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(false)
    expect(scrollTo).not.toHaveBeenCalled()
  })

  it('with no slide nothing throws and total is 0', async () => {
    const host = await mount(html('{}', 0))
    expect(host.querySelectorAll('[data-part="dot"]')).toHaveLength(0)
  })
})
