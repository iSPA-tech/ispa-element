import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flush, mount } from './alpine.ts'

beforeEach(() => {
  vi.stubGlobal('requestAnimationFrame', (fn: () => void) => {
    fn()
    return 1
  })
  vi.stubGlobal('cancelAnimationFrame', () => {})
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: query === '(hover: hover) and (pointer: fine)', media: query }))
})
afterEach(() => {
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

const html = '<div class="i-card" x-data="ispaSpotlight"><div data-part="spotlight"></div></div>'
const move = (el: HTMLElement, clientX: number, clientY: number) => {
  el.getBoundingClientRect = () => ({ left: 100, top: 50, width: 300, height: 200, right: 400, bottom: 250, x: 100, y: 50, toJSON() {} })
  el.dispatchEvent(new MouseEvent('pointermove', { clientX, clientY, bubbles: true }))
}

describe('ispaSpotlight', () => {
  it('sets --x and --y on the card while the pointer moves over it', async () => {
    const host = await mount(html)
    const card = host.querySelector<HTMLElement>('.i-card')!
    move(card, 160, 90)
    expect(card.style.getPropertyValue('--x')).toBe('60px')
    expect(card.style.getPropertyValue('--y')).toBe('40px')
  })

  it('stops following and clears the variables when the card is removed', async () => {
    const host = await mount(html)
    const card = host.querySelector<HTMLElement>('.i-card')!
    move(card, 160, 90)
    host.remove()
    await flush()
    expect(card.style.getPropertyValue('--x')).toBe('')
    move(card, 200, 100)
    expect(card.style.getPropertyValue('--x')).toBe('')
  })
})
