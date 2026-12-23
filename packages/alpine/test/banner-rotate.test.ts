import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flush, mount } from './alpine.ts'

const MESSAGES = ['Free shipping this week', 'New range in store', 'Book a visit']

function reduced(on: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: on && query.includes('reduce'), media: query, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }))
}

const html = (interval = 1000) => `
<div hidden data-variant="announcement" x-data='ispaBanner({ variant: "announcement", messages: ${JSON.stringify(MESSAGES)}, interval: ${interval} })'>
  <div data-part="messages">
    ${MESSAGES.map((m, i) => `<p data-current="${i === 0}" x-bind:data-current="index === ${i}">${m}</p>`).join('')}
  </div>
  <p data-part="live" aria-live="polite" x-text="live"></p>
  <div data-part="rotate">
    <button type="button" data-part="previous" x-on:click="previous()">prev</button>
    <button type="button" data-part="toggle" hidden x-bind:hidden="!canPlay" x-on:click="toggle()">toggle</button>
    <button type="button" data-part="next" x-on:click="next()">next</button>
  </div>
</div>`

const current = (host: HTMLElement) => Array.from(host.querySelectorAll('[data-part="messages"] p')).findIndex((p) => p.getAttribute('data-current') === 'true')
const root = (host: HTMLElement) => host.firstElementChild as HTMLElement
const part = (host: HTMLElement, name: string) => host.querySelector<HTMLElement>(`[data-part="${name}"]`)!

// Only the interval is faked: Alpine's own settling uses real timeouts.
const tick = async (ms: number) => {
  vi.advanceTimersByTime(ms)
  await flush()
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] })
  reduced(false)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

describe('ispaBanner rotating messages', () => {
  it('rotates by itself, wraps, and says nothing in the live text', async () => {
    const host = await mount(html())
    expect(current(host)).toBe(0)
    await tick(1000)
    expect(current(host)).toBe(1)
    await tick(2000)
    expect(current(host)).toBe(0)
    expect(part(host, 'live').textContent).toBe('')
    expect(part(host, 'toggle').hidden).toBe(false)
  })

  it('pauses on hover and on focus inside, then counts a full interval again', async () => {
    const host = await mount(html())
    root(host).dispatchEvent(new MouseEvent('mouseenter'))
    await tick(3000)
    expect(current(host)).toBe(0)
    root(host).dispatchEvent(new MouseEvent('mouseleave'))
    await tick(999)
    expect(current(host)).toBe(0)
    await tick(1)
    expect(current(host)).toBe(1)
    part(host, 'next').dispatchEvent(new FocusEvent('focusin', { bubbles: true }))
    await tick(3000)
    expect(current(host)).toBe(1)
    root(host).dispatchEvent(new FocusEvent('focusout', { relatedTarget: document.body }))
    await tick(1000)
    expect(current(host)).toBe(2)
  })

  it('waits while the document is hidden', async () => {
    const host = await mount(html())
    Object.defineProperty(document, 'hidden', { value: true, configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))
    await tick(3000)
    expect(current(host)).toBe(0)
    Object.defineProperty(document, 'hidden', { value: false, configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))
    await tick(1000)
    expect(current(host)).toBe(1)
  })

  it('the pause button stops it until pressed again', async () => {
    const host = await mount(html())
    part(host, 'toggle').click()
    await tick(3000)
    expect(current(host)).toBe(0)
    part(host, 'toggle').click()
    await tick(1000)
    expect(current(host)).toBe(1)
  })

  it('previous and next move by hand and announce the new message', async () => {
    const host = await mount(html())
    part(host, 'previous').click()
    await flush()
    expect(current(host)).toBe(2)
    expect(part(host, 'live').textContent).toBe('Book a visit')
    part(host, 'next').click()
    await flush()
    expect(current(host)).toBe(0)
    expect(part(host, 'live').textContent).toBe('Free shipping this week')
  })

  it('under reduced motion nothing rotates and the pause button stays hidden, but previous and next work', async () => {
    reduced(true)
    const host = await mount(html())
    expect(part(host, 'toggle').hidden).toBe(true)
    await tick(5000)
    expect(current(host)).toBe(0)
    part(host, 'next').click()
    await flush()
    expect(current(host)).toBe(1)
  })

  it('closing stops the rotation', async () => {
    const host = await mount(html())
    part(host, 'next').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await tick(3000)
    expect(current(host)).toBe(0)
    expect(root(host).hidden).toBe(true)
  })
})
