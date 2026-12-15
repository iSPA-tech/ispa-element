import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flush, mount } from './alpine.ts'

const setScroll = (y: number) => {
  Object.defineProperty(window, 'scrollY', { value: y, configurable: true })
  Object.defineProperty(window, 'innerHeight', { value: 800, configurable: true })
  Object.defineProperty(document.documentElement, 'scrollHeight', { value: 3000, configurable: true })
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

const html = (options = '{ hide: true, offset: 64 }') => `
<header data-state="top" x-data="ispaStickyHeader(${options})" x-bind:data-state="state">
  <a id="link" href="/">Home</a>
  <details><summary>Menu</summary><a href="/x">X</a></details>
</header>`
const state = (host: HTMLElement) => host.querySelector('header')!.dataset.state

describe('ispaStickyHeader', () => {
  it('pins, hides on the way down past the offset and shows on the way up', async () => {
    const host = await mount(html())
    expect(state(host)).toBe('top')
    setScroll(30)
    await flush()
    expect(state(host)).toBe('pinned')
    setScroll(300)
    await flush()
    expect(state(host)).toBe('hidden')
    setScroll(250)
    await flush()
    expect(state(host)).toBe('pinned')
  })

  it('hide off never hides', async () => {
    const host = await mount(html('{ hide: false }'))
    setScroll(900)
    await flush()
    expect(state(host)).toBe('pinned')
  })

  it('focus moving into a hidden header shows it at once and keeps it while focus is inside', async () => {
    const host = await mount(html())
    setScroll(300)
    await flush()
    expect(state(host)).toBe('hidden')
    host.querySelector<HTMLElement>('#link')!.focus()
    await flush()
    expect(state(host)).toBe('pinned')
    setScroll(600)
    await flush()
    expect(state(host)).toBe('pinned')
  })

  it('an open details inside keeps it shown', async () => {
    const host = await mount(html())
    setScroll(300)
    await flush()
    host.querySelector('details')!.open = true
    setScroll(600)
    await flush()
    expect(state(host)).toBe('pinned')
  })

  it('stops listening when removed', async () => {
    const host = await mount(html())
    host.remove()
    await flush()
    setScroll(300)
    await flush()
    expect(host.querySelector('header')!.dataset.state).toBe('top')
  })
})
