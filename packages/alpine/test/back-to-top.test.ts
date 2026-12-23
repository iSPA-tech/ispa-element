import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flush, mount } from './alpine.ts'

const scrollTo = vi.fn()
const setScroll = (y: number, height = 3000) => {
  Object.defineProperty(window, 'scrollY', { value: y, configurable: true })
  Object.defineProperty(window, 'innerHeight', { value: 800, configurable: true })
  Object.defineProperty(document.documentElement, 'scrollHeight', { value: height, configurable: true })
  window.dispatchEvent(new Event('scroll'))
}
beforeEach(() => {
  scrollTo.mockReset()
  window.scrollTo = scrollTo as unknown as typeof window.scrollTo
  vi.stubGlobal('requestAnimationFrame', (fn: () => void) => {
    fn()
    return 1
  })
  setScroll(0)
})
afterEach(() => {
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

const html = `
<main><a id="first" href="/x">First</a></main>
<button type="button" data-state="hidden" tabindex="-1" aria-hidden="true" aria-label="Back to top"
  x-data="ispaBackToTop({ threshold: 400 })" x-on:click="go()"
  x-bind:data-state="shown ? 'shown' : 'hidden'" x-bind:tabindex="shown ? null : -1" x-bind:aria-hidden="shown ? null : 'true'">
  <svg><circle data-part="ring-bar" x-bind:style="{ strokeDashoffset: dashoffset }" /></svg>
</button>`

describe('ispaBackToTop', () => {
  it('shows past the threshold and hides above it', async () => {
    const host = await mount(html)
    const button = host.querySelector('button')!
    expect(button.dataset.state).toBe('hidden')
    setScroll(401)
    await flush()
    expect(button.dataset.state).toBe('shown')
    expect(button.hasAttribute('tabindex')).toBe(false)
    expect(button.hasAttribute('aria-hidden')).toBe(false)
    setScroll(10)
    await flush()
    expect(button.dataset.state).toBe('hidden')
    expect(button.getAttribute('tabindex')).toBe('-1')
  })

  it('the ring follows the page progress', async () => {
    const host = await mount(html)
    setScroll(1100, 3000)
    await flush()
    expect(host.querySelector('[data-part="ring-bar"]')!.getAttribute('style')).toContain('stroke-dashoffset: 50')
  })

  it('a click scrolls to the top and moves focus into the page', async () => {
    const host = await mount(html)
    setScroll(900)
    await flush()
    host.querySelector('button')!.click()
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' })
    expect(document.activeElement?.tagName).toBe('MAIN')
  })

  it('stops listening when removed', async () => {
    const host = await mount(html)
    host.remove()
    await flush()
    setScroll(900)
    await flush()
    expect(scrollTo).not.toHaveBeenCalled()
  })
})
