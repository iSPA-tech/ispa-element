import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { flush, mount } from './alpine.ts'

const setOnline = (value: boolean) => Object.defineProperty(navigator, 'onLine', { value, configurable: true })
beforeEach(() => setOnline(true))
afterEach(() => {
  setOnline(true)
  document.body.innerHTML = ''
})

const html = `
<div role="status" data-state="online" x-data="ispaNetworkStatus()" x-bind:data-state="state">
  <div hidden data-part="bar" x-bind:hidden="state === 'online'">
    <span data-part="offline" x-bind:hidden="state !== 'offline'">Offline</span>
    <span data-part="online" hidden x-bind:hidden="state !== 'restored'">Back online</span>
  </div>
</div>`

const root = (host: HTMLElement) => host.firstElementChild as HTMLElement
const visible = (host: HTMLElement, part: string) => !host.querySelector<HTMLElement>(`[data-part="${part}"]`)!.hidden

describe('ispaNetworkStatus', () => {
  it('keeps the bar hidden while online', async () => {
    const host = await mount(html)
    expect(root(host).getAttribute('data-state')).toBe('online')
    expect(visible(host, 'bar')).toBe(false)
  })

  it('shows the offline text, then the back-online text, when the events come', async () => {
    const host = await mount(html)
    window.dispatchEvent(new Event('offline'))
    await flush()
    expect(root(host).getAttribute('data-state')).toBe('offline')
    expect(visible(host, 'bar')).toBe(true)
    expect(visible(host, 'offline')).toBe(true)
    expect(visible(host, 'online')).toBe(false)
    window.dispatchEvent(new Event('online'))
    await flush()
    expect(root(host).getAttribute('data-state')).toBe('restored')
    expect(visible(host, 'offline')).toBe(false)
    expect(visible(host, 'online')).toBe(true)
  })

  it('starts offline on a page that loads offline', async () => {
    setOnline(false)
    const host = await mount(html)
    expect(root(host).getAttribute('data-state')).toBe('offline')
    expect(visible(host, 'bar')).toBe(true)
  })

  it('stops listening when it is removed', async () => {
    const host = await mount(html)
    const el = root(host)
    host.remove()
    await flush()
    window.dispatchEvent(new Event('offline'))
    await flush()
    expect(el.getAttribute('data-state')).toBe('online')
  })
})
