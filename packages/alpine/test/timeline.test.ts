import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flush, mount, reducedMotion } from './alpine.ts'

let frames: Array<() => void> = []
beforeEach(() => {
  frames = []
  vi.stubGlobal('requestAnimationFrame', (fn: () => void) => frames.push(fn))
  vi.stubGlobal('cancelAnimationFrame', () => {})
  Object.defineProperty(window, 'innerHeight', { value: 800, configurable: true })
  Object.defineProperty(window, 'scrollY', { value: 0, configurable: true })
  Object.defineProperty(document.documentElement, 'scrollHeight', { value: 3000, configurable: true })
})
afterEach(() => {
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

// The markup the Blade view renders with `progress`: every item lit, every line full.
const item = (top: number) =>
  `<li data-state="lit"><span data-part="line"><span data-part="line-fill" class="[--fill:1]"></span></span><span data-part="dot" data-top="${top}"></span></li>`
const markup = (motion: boolean) =>
  `<div ${motion ? 'data-motion="expressive"' : ''}><ol x-data="ispaTimeline">${[95, 295, 495, 695].map(item).join('')}</ol></div>`

async function mountTimeline(motion = true) {
  const host = await mount(markup(motion))
  host.querySelectorAll<HTMLElement>('[data-part="dot"]').forEach((dot) => {
    dot.getBoundingClientRect = () => ({ top: Number(dot.dataset.top), height: 10, bottom: 0, left: 0, right: 0, width: 10, x: 0, y: 0, toJSON: () => ({}) })
  })
  return host
}
const states = (host: Element) => Array.from(host.querySelectorAll('li')).map((li) => li.dataset.state)
const scroll = async () => {
  window.dispatchEvent(new Event('scroll'))
  frames.splice(0).forEach((fn) => fn())
  await flush()
}

describe('ispaTimeline', () => {
  it('lights the items above the middle of the viewport and fills their lines, under the expressive switch', async () => {
    const host = await mountTimeline()
    await scroll()
    expect(states(host)).toEqual(['lit', 'lit', 'idle', 'idle'])
    expect(Array.from(host.querySelectorAll<HTMLElement>('[data-part="line-fill"]')).map((el) => el.style.getPropertyValue('--fill'))).toEqual(['1', '0.5', '0', '0'])
  })

  it('leaves every item lit and every line full without the switch', async () => {
    const host = await mountTimeline(false)
    await scroll()
    expect(states(host)).toEqual(['lit', 'lit', 'lit', 'lit'])
  })

  it('leaves every item lit and every line full under reduced motion', async () => {
    reducedMotion()
    const host = await mountTimeline()
    await scroll()
    expect(states(host)).toEqual(['lit', 'lit', 'lit', 'lit'])
  })

  it('goes back to lit when the switch is turned off', async () => {
    const host = await mountTimeline()
    await scroll()
    host.querySelector('[data-motion]')!.removeAttribute('data-motion')
    await flush()
    expect(states(host)).toEqual(['lit', 'lit', 'lit', 'lit'])
  })

  it('stops listening and puts the items back to lit when it is removed', async () => {
    const host = await mountTimeline()
    await scroll()
    host.querySelector('ol')!.remove()
    await flush()
    window.dispatchEvent(new Event('scroll'))
    frames.splice(0).forEach((fn) => fn())
    expect(frames).toEqual([])
  })
})
