import { afterEach, describe, expect, it, vi } from 'vitest'
import { flush, mount } from './alpine.ts'

afterEach(() => {
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

let resize: () => void = () => {}
function layout(scrollHeight: number, clientHeight: number) {
  const state = { scrollHeight, clientHeight }
  Object.defineProperty(HTMLElement.prototype, 'scrollHeight', { get: () => state.scrollHeight, configurable: true })
  Object.defineProperty(HTMLElement.prototype, 'clientHeight', { get: () => state.clientHeight, configurable: true })
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(cb: () => void) {
        resize = cb
      }
      observe() {}
      disconnect() {}
    },
  )
  return state
}

const html = `
<div data-state="collapsed" x-data="ispaReadMore({ lines: 3 })" x-bind:data-state="expanded ? 'expanded' : 'collapsed'">
  <div id="rm" data-part="body" class="line-clamp-[var(--lines)]" x-bind:class="expanded ? 'line-clamp-none' : 'line-clamp-[var(--lines)]'" style="--lines: 3">Long text.</div>
  <div data-part="row" class="data-[measured=false]:min-h-9" data-measured="false" x-bind:data-measured="measured">
    <button type="button" hidden aria-controls="rm" aria-expanded="false" x-bind:hidden="!showButton" x-bind:aria-expanded="expanded" x-on:click="toggle()">
      <span x-show="!expanded">Read more</span><span x-show="expanded" style="display: none">Show less</span>
    </button>
  </div>
</div>`

const root = (host: HTMLElement) => host.firstElementChild as HTMLElement
const button = (host: HTMLElement) => host.querySelector('button')!

describe('ispaReadMore', () => {
  it('shows the button only when the text is cut off, and frees the reserved row', async () => {
    layout(200, 72)
    const host = await mount(html)
    expect(button(host).hidden).toBe(false)
    expect(host.querySelector('[data-part="row"]')!.getAttribute('data-measured')).toBe('true')
  })

  it('keeps the button hidden when the text fits', async () => {
    layout(72, 72)
    const host = await mount(html)
    expect(button(host).hidden).toBe(true)
  })

  it('opens and closes, with aria-expanded and the clamp swapped', async () => {
    layout(200, 72)
    const host = await mount(html)
    button(host).click()
    await flush()
    expect(root(host).getAttribute('data-state')).toBe('expanded')
    expect(button(host).getAttribute('aria-expanded')).toBe('true')
    expect(host.querySelector('[data-part="body"]')!.classList.contains('line-clamp-none')).toBe(true)
    button(host).click()
    await flush()
    expect(root(host).getAttribute('data-state')).toBe('collapsed')
    expect(button(host).getAttribute('aria-expanded')).toBe('false')
  })

  it('adds and removes the button when the box is resized', async () => {
    const state = layout(72, 72)
    const host = await mount(html)
    expect(button(host).hidden).toBe(true)
    state.scrollHeight = 180
    resize()
    await flush()
    expect(button(host).hidden).toBe(false)
    state.scrollHeight = 72
    resize()
    await flush()
    expect(button(host).hidden).toBe(true)
  })

  it('keeps the button while open, and measures again once closed', async () => {
    const state = layout(200, 72)
    const host = await mount(html)
    button(host).click()
    await flush()
    state.clientHeight = 200
    resize()
    await flush()
    expect(button(host).hidden).toBe(false)
    state.clientHeight = 72
    state.scrollHeight = 72
    button(host).click()
    await flush()
    expect(button(host).hidden).toBe(true)
  })
})
