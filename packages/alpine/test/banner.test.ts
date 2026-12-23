import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flush, mount } from './alpine.ts'

beforeEach(() => localStorage.clear())
afterEach(() => {
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

const html = (config = "{ key: 'promo', days: 1, variant: 'popup' }") =>
  `<div x-data="ispaBanner(${config})" hidden role="dialog"><p>Offer</p><button type="button" data-part="ok" @click="close()">OK</button><button type="button" data-part="close" @click="close()">x</button></div>`

describe('ispaBanner', () => {
  it('shows itself once the script has read an empty storage', async () => {
    const host = await mount(html())
    expect(host.firstElementChild!.hasAttribute('hidden')).toBe(false)
  })

  it('stays hidden when it was dismissed and shows again after it expires', async () => {
    localStorage.setItem('ispa-banner:promo', String(Date.now() + 100000))
    expect((await mount(html())).firstElementChild!.hasAttribute('hidden')).toBe(true)
    document.body.innerHTML = ''
    localStorage.setItem('ispa-banner:promo', String(Date.now() - 1))
    expect((await mount(html())).firstElementChild!.hasAttribute('hidden')).toBe(false)
  })

  it('close hides it, stores the key for the days and raises ispa-dismiss', async () => {
    const host = await mount(html())
    const root = host.firstElementChild as HTMLElement
    const seen = vi.fn()
    root.addEventListener('ispa-dismiss', seen)
    host.querySelector<HTMLElement>('[data-part="ok"]')!.click()
    await flush()
    expect(root.hasAttribute('hidden')).toBe(true)
    expect(seen).toHaveBeenCalledTimes(1)
    const until = Number(localStorage.getItem('ispa-banner:promo'))
    expect(until).toBeGreaterThan(Date.now() + 23 * 3600 * 1000)
  })

  it('Escape inside it closes a popup and an announcement but not a consent notice; elsewhere it does nothing', async () => {
    const escapeIn = (host: HTMLElement) => host.querySelector('[data-part="ok"]')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    const popup = await mount(html())
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await flush()
    expect(popup.firstElementChild!.hasAttribute('hidden')).toBe(false)
    escapeIn(popup)
    await flush()
    expect(popup.firstElementChild!.hasAttribute('hidden')).toBe(true)
    document.body.innerHTML = ''
    const consent = await mount(html("{ key: '', variant: 'consent' }"))
    escapeIn(consent)
    await flush()
    expect(consent.firstElementChild!.hasAttribute('hidden')).toBe(false)
  })

  it('no key means no storage access, and blocked storage does not break it', async () => {
    const get = vi.spyOn(Storage.prototype, 'getItem')
    const host = await mount(html("{ key: '' }"))
    host.querySelector<HTMLElement>('[data-part="ok"]')!.click()
    await flush()
    expect(get).not.toHaveBeenCalled()
    document.body.innerHTML = ''
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    expect((await mount(html())).firstElementChild!.hasAttribute('hidden')).toBe(false)
  })

  it('open: false keeps it closed', async () => {
    const host = await mount(html("{ open: false }"))
    expect(host.firstElementChild!.hasAttribute('hidden')).toBe(true)
  })
})
