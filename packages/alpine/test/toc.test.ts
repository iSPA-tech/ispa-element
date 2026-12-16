import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flush, mount } from './alpine.ts'

type Entry = { target: Element; isIntersecting: boolean; boundingClientRect: { top: number }; rootBounds: { top: number } }
let fire: (entries: Entry[]) => void = () => {}
beforeEach(() => {
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(cb: (entries: Entry[]) => void) {
        fire = cb
      }
      observe() {}
      disconnect() {}
    },
  )
  Element.prototype.scrollIntoView = vi.fn()
})
afterEach(() => {
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

const html = `
<h2 id="intro">Intro</h2><h2 id="setup">Setup</h2>
<nav x-data="ispaToc()">
  <button type="button" data-part="toggle" hidden x-bind:hidden="false" @click="toggle()" x-bind:aria-expanded="open">Show contents</button>
  <div data-part="list" x-bind:class="open ? '' : 'max-lg:hidden'">
    <a href="#intro" data-part="link" data-id="intro" @click="go($event, 'intro')" x-bind:aria-current="active === 'intro' ? 'location' : null">Intro</a>
    <a href="#setup" data-part="link" data-id="setup" @click="go($event, 'setup')" x-bind:aria-current="active === 'setup' ? 'location' : null">Setup</a>
  </div>
</nav>`

describe('ispaToc', () => {
  it('marks the heading being read with aria-current location', async () => {
    const host = await mount(html)
    fire([
      { target: document.getElementById('intro')!, isIntersecting: false, boundingClientRect: { top: -300 }, rootBounds: { top: 0 } },
      { target: document.getElementById('setup')!, isIntersecting: true, boundingClientRect: { top: 80 }, rootBounds: { top: 0 } },
    ])
    await flush()
    const links = host.querySelectorAll('[data-part="link"]')
    expect(links[1]!.getAttribute('aria-current')).toBe('location')
    expect(links[0]!.hasAttribute('aria-current')).toBe(false)
  })

  it('a click scrolls, sets the hash and does not follow the link', async () => {
    const host = await mount(html)
    const event = new MouseEvent('click', { bubbles: true, cancelable: true })
    host.querySelectorAll('[data-part="link"]')[1]!.dispatchEvent(event)
    await flush()
    expect(event.defaultPrevented).toBe(true)
    expect(Element.prototype.scrollIntoView).toHaveBeenCalled()
    expect(window.location.hash).toBe('#setup')
    expect(host.querySelectorAll('[data-part="link"]')[1]!.getAttribute('aria-current')).toBe('location')
  })

  it('the toggle shows itself with the script and opens the list', async () => {
    const host = await mount(html)
    const button = host.querySelector<HTMLButtonElement>('[data-part="toggle"]')!
    const list = host.querySelector('[data-part="list"]')!
    expect(button.hasAttribute('hidden')).toBe(false)
    expect(list.classList.contains('max-lg:hidden')).toBe(true)
    button.click()
    await flush()
    expect(button.getAttribute('aria-expanded')).toBe('true')
    expect(list.classList.contains('max-lg:hidden')).toBe(false)
  })
})

describe('ispaToc chips', () => {
  const chips = `
<h2 id="intro">Intro</h2><h2 id="setup">Setup</h2><h2 id="keys">Keys</h2>
<nav x-data="ispaToc()" data-layout="chips">
  <div data-part="list">
    <a href="#intro" data-part="link" data-id="intro" @click="go($event, 'intro')" x-bind:aria-current="active === 'intro' ? 'location' : null">Intro</a>
    <a href="#setup" data-part="link" data-id="setup" @click="go($event, 'setup')" x-bind:aria-current="active === 'setup' ? 'location' : null">Setup</a>
    <a href="#keys" data-part="link" data-id="keys" @click="go($event, 'keys')" x-bind:aria-current="active === 'keys' ? 'location' : null">Keys</a>
  </div>
</nav>`

  it('scrolls the row, not the page, to show the chip being read', async () => {
    const host = await mount(chips)
    const strip = host.querySelector<HTMLElement>('[data-part="list"]')!
    Object.defineProperties(strip, { clientWidth: { value: 200 }, scrollWidth: { value: 900 } })
    host.querySelectorAll<HTMLElement>('[data-part="link"]').forEach((a, i) => Object.defineProperties(a, { offsetLeft: { value: 100 + i * 150 }, offsetWidth: { value: 120 } }))
    const scrollTo = vi.fn()
    strip.scrollTo = scrollTo as never
    fire([
      { target: document.getElementById('intro')!, isIntersecting: false, boundingClientRect: { top: -400 }, rootBounds: { top: 0 } },
      { target: document.getElementById('setup')!, isIntersecting: false, boundingClientRect: { top: -300 }, rootBounds: { top: 0 } },
      { target: document.getElementById('keys')!, isIntersecting: true, boundingClientRect: { top: 60 }, rootBounds: { top: 0 } },
    ])
    await flush()
    expect(scrollTo).toHaveBeenCalledWith({ left: 328, behavior: 'smooth' })
    expect(Element.prototype.scrollIntoView).not.toHaveBeenCalled()
  })

  it('the list layout has no row to scroll', async () => {
    const host = await mount(html)
    fire([{ target: document.getElementById('setup')!, isIntersecting: true, boundingClientRect: { top: 80 }, rootBounds: { top: 0 } }])
    await flush()
    expect(host.querySelector('[data-layout]')).toBeNull()
  })
})
