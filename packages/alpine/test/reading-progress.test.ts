import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flush, mount } from './alpine.ts'

const setScroll = (y: number, height = 2000) => {
  Object.defineProperty(window, 'scrollY', { value: y, configurable: true })
  Object.defineProperty(window, 'innerHeight', { value: 800, configurable: true })
  Object.defineProperty(document.documentElement, 'scrollHeight', { value: height, configurable: true })
  window.dispatchEvent(new Event('scroll'))
}
beforeEach(() => {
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

const html = (target = '') => `
<div aria-hidden="true" x-data="ispaReadingProgress({ target: '${target}' })">
  <div data-part="bar" style="transform: scaleX(0)" x-bind:style="{ transform: 'scaleX(' + scale + ')' }"></div>
</div>`
const bar = (host: HTMLElement) => host.querySelector('[data-part="bar"]')!.getAttribute('style')

describe('ispaReadingProgress', () => {
  it('fills with the page progress', async () => {
    const host = await mount(html())
    expect(bar(host)).toContain('scaleX(0)')
    setScroll(600)
    await flush()
    expect(bar(host)).toContain('scaleX(0.5)')
    setScroll(1200)
    await flush()
    expect(bar(host)).toContain('scaleX(1)')
  })

  it('stays empty on a page that cannot scroll', async () => {
    const host = await mount(html())
    setScroll(0, 700)
    await flush()
    expect(bar(host)).toContain('scaleX(0)')
  })

  it('measures progress through the target element', async () => {
    const post = document.createElement('article')
    post.id = 'post'
    let top = 100
    post.getBoundingClientRect = () => ({ top, bottom: top + 2000, height: 2000, left: 0, right: 0, width: 0, x: 0, y: top, toJSON: () => ({}) })
    document.body.append(post)
    const host = await mount(html('#post'))
    top = -600
    window.dispatchEvent(new Event('scroll'))
    await flush()
    expect(bar(host)).toContain('scaleX(0.5)')
  })

  it('a selector that matches nothing measures the page', async () => {
    const host = await mount(html('#ghost'))
    setScroll(600)
    await flush()
    expect(bar(host)).toContain('scaleX(0.5)')
  })
})
