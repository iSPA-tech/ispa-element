import { afterEach, describe, expect, it, vi } from 'vitest'
import { flush, mount } from './alpine.ts'

afterEach(() => {
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
  Object.defineProperty(document, 'hidden', { value: false, configurable: true })
})

const html = (autoplay = true, items = '<li><a href="/a">A</a></li><li><span>B</span></li>') => `
<div class="group" x-data="ispaTicker({ autoplay: ${autoplay} })" data-loop="false" data-paused="false" data-hidden="false" data-pause="Pause" data-play="Play">
  <div data-part="viewport" tabindex="0"><div data-part="track"><ul data-part="copy">${items}</ul></div></div>
  <button type="button" hidden x-bind:hidden="!looping" x-on:click="toggle()" x-bind:aria-label="paused ? $root.dataset.play : $root.dataset.pause" aria-label="Pause">x</button>
</div>`
const reduced = (on: boolean) =>
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: on && query.includes('reduce'), media: query, addEventListener() {}, removeEventListener() {} }))

describe('ispaTicker', () => {
  it('adds an aria-hidden inert second copy, starts the loop and shows the button', async () => {
    const host = await mount(html())
    const root = host.firstElementChild as HTMLElement
    const copies = host.querySelectorAll('[data-part="copy"]')
    expect(copies).toHaveLength(2)
    expect(copies[1]!.getAttribute('aria-hidden')).toBe('true')
    expect(copies[1]!.hasAttribute('inert')).toBe(true)
    expect(copies[1]!.children).toHaveLength(2)
    expect(root.dataset.loop).toBe('true')
    expect(host.querySelector('button')!.hidden).toBe(false)
  })

  it('paces the loop by speed from the width of one copy, unless a duration is set', async () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ width: 600 } as DOMRect)
    const host = await mount(html().replace('ispaTicker({ autoplay: true })', 'ispaTicker({ autoplay: true, speed: 60, duration: 0 })'))
    expect((host.querySelector('[data-part="track"]') as HTMLElement).style.getPropertyValue('--marquee-duration')).toBe('10s')
    const fixed = await mount(html().replace('ispaTicker({ autoplay: true })', 'ispaTicker({ autoplay: true, speed: 60, duration: 12 })'))
    expect((fixed.querySelector('[data-part="track"]') as HTMLElement).style.getPropertyValue('--marquee-duration')).toBe('')
    vi.restoreAllMocks()
  })

  it('the button pauses and plays, and its name follows', async () => {
    const host = await mount(html())
    const root = host.firstElementChild as HTMLElement
    const button = host.querySelector('button')!
    button.click()
    await flush()
    expect(root.dataset.paused).toBe('true')
    expect(button.getAttribute('aria-label')).toBe('Play')
    button.click()
    await flush()
    expect(root.dataset.paused).toBe('false')
    expect(button.getAttribute('aria-label')).toBe('Pause')
  })

  it('writes data-hidden while the document is hidden', async () => {
    const host = await mount(html())
    const root = host.firstElementChild as HTMLElement
    Object.defineProperty(document, 'hidden', { value: true, configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))
    expect(root.dataset.hidden).toBe('true')
    Object.defineProperty(document, 'hidden', { value: false, configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))
    expect(root.dataset.hidden).toBe('false')
  })

  it('autoplay off: no second copy, no loop, no button, and the strip takes focus', async () => {
    const host = await mount(html(false))
    expect(host.querySelectorAll('[data-part="copy"]')).toHaveLength(1)
    expect((host.firstElementChild as HTMLElement).dataset.loop).toBe('false')
    expect(host.querySelector('button')!.hidden).toBe(true)
    expect(host.querySelector<HTMLElement>('[data-part="viewport"]')!.tabIndex).toBe(0)
  })

  it('reduced motion: no second copy, no loop, no button, and the strip takes focus', async () => {
    reduced(true)
    const host = await mount(html())
    expect(host.querySelectorAll('[data-part="copy"]')).toHaveLength(1)
    expect((host.firstElementChild as HTMLElement).dataset.loop).toBe('false')
    expect(host.querySelector('button')!.hidden).toBe(true)
    expect(host.querySelector<HTMLElement>('[data-part="viewport"]')!.tabIndex).toBe(0)
  })

  it('no items: no loop', async () => {
    const host = await mount(html(true, ''))
    expect(host.querySelectorAll('[data-part="copy"]')).toHaveLength(1)
    expect(host.querySelector('button')!.hidden).toBe(true)
  })

  it('takes the server tab stop away once the loop runs', async () => {
    const host = await mount(html())
    expect(host.querySelector('[data-part="viewport"]')!.hasAttribute('tabindex')).toBe(false)
  })
})
