import { mount } from '@vue/test-utils'
import { createSSRApp, h, nextTick } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { IBanner, IspaElement } from '../src/index.ts'
import { expectContract } from './contract.ts'

beforeEach(() => localStorage.clear())
afterEach(() => {
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

const mountBanner = async (props: Record<string, unknown> = {}, slots: Record<string, unknown> = { default: 'We use cookies.' }) => {
  const w = mount(IBanner, { props, slots: slots as never, attachTo: document.body, global: { plugins: [IspaElement] } })
  await nextTick()
  return w
}

describe('IBanner', () => {
  it('is hidden in the server markup and visible once mounted', async () => {
    const html = await renderToString(createSSRApp({ render: () => h(IBanner, null, () => 'Hello') }).use(IspaElement))
    expect(html).toContain('hidden')
    const w = await mountBanner()
    expect(w.attributes('hidden')).toBeUndefined()
  })

  it('the close button dismisses, emits dismiss and stores the key', async () => {
    const w = await mountBanner({ storageKey: 'promo', dismissFor: 1 })
    await w.get('[data-part="close"]').trigger('click')
    expect(w.attributes('hidden')).toBeDefined()
    expect(w.emitted('dismiss')).toHaveLength(1)
    expect(w.emitted('update:modelValue')?.at(-1)).toEqual([false])
    const until = Number(localStorage.getItem('ispa-banner:promo'))
    expect(until).toBeGreaterThan(Date.now() + 23 * 3600 * 1000)
    expect(until).toBeLessThanOrEqual(Date.now() + 24 * 3600 * 1000)
  })

  it('stays hidden when it was already dismissed', async () => {
    localStorage.setItem('ispa-banner:promo', String(Date.now() + 100000))
    const w = await mountBanner({ storageKey: 'promo' })
    expect(w.attributes('hidden')).toBeDefined()
  })

  it('shows again when the dismissal has expired', async () => {
    localStorage.setItem('ispa-banner:promo', String(Date.now() - 1))
    expect((await mountBanner({ storageKey: 'promo' })).attributes('hidden')).toBeUndefined()
  })

  it('consent is a non-modal dialog and Escape does not close it', async () => {
    const w = await mountBanner({ variant: 'consent', label: 'Cookies' })
    expect(w.attributes('role')).toBe('dialog')
    expect(w.attributes('aria-modal')).toBe('false')
    expect(w.attributes('aria-label')).toBe('Cookies')
    w.element.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await nextTick()
    expect(w.attributes('hidden')).toBeUndefined()
  })

  it('popup closes on Escape pressed inside it, and only there', async () => {
    const w = await mountBanner({ variant: 'popup' })
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await nextTick()
    expect(w.attributes('hidden')).toBeUndefined()
    await w.get('[data-part="close"]').trigger('keydown', { key: 'Escape' })
    await nextTick()
    expect(w.attributes('hidden')).toBeDefined()
  })

  it('announcement has role region and a label, and closes on Escape', async () => {
    const w = await mountBanner({ label: 'Announcement' })
    expect(w.attributes('role')).toBe('region')
    expect(w.attributes('aria-label')).toBe('Announcement')
    await w.get('[data-part="close"]').trigger('keydown', { key: 'Escape' })
    await nextTick()
    expect(w.attributes('hidden')).toBeDefined()
  })

  it('no storageKey means no storage access', async () => {
    const get = vi.spyOn(Storage.prototype, 'getItem')
    const set = vi.spyOn(Storage.prototype, 'setItem')
    const w = await mountBanner()
    await w.get('[data-part="close"]').trigger('click')
    expect(get).not.toHaveBeenCalled()
    expect(set).not.toHaveBeenCalled()
  })

  it('blocked storage does not break it', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    const w = await mountBanner({ storageKey: 'promo' })
    expect(w.attributes('hidden')).toBeUndefined()
    await w.get('[data-part="close"]').trigger('click')
    expect(w.attributes('hidden')).toBeDefined()
  })

  it('is fixed, never in the flow, and the place follows the variant and the placement', async () => {
    expect((await mountBanner()).classes()).toContain('fixed')
    expect((await mountBanner()).classes()).toContain('top-0')
    expect((await mountBanner({ variant: 'consent' })).classes().join(' ')).toContain('bottom-0')
    expect((await mountBanner({ variant: 'popup' })).classes().join(' ')).toContain('right-4')
    expect((await mountBanner({ variant: 'popup', placement: 'bottom-start' })).classes().join(' ')).toContain('left-4')
  })

  it('the actions slot gets close() and dismissible false hides the close button', async () => {
    const w = await mountBanner({ variant: 'consent', dismissible: false }, { default: 'Cookies', actions: (p: { close: () => void }) => h('button', { 'data-test': 'ok', onClick: p.close }, 'OK') })
    expect(w.find('[data-part="close"]').exists()).toBe(false)
    await w.get('[data-test="ok"]').trigger('click')
    expect(w.attributes('hidden')).toBeDefined()
  })

  it('modelValue false keeps it hidden and true shows it', async () => {
    const w = await mountBanner({ modelValue: false })
    expect(w.attributes('hidden')).toBeDefined()
    await w.setProps({ modelValue: true })
    expect(w.attributes('hidden')).toBeUndefined()
  })

  it('matches its contract', () => {
    expectContract(IBanner, 'banner')
  })

  it('a consent notice has no close button unless the page asks for one', async () => {
    expect((await mountBanner({ variant: 'consent' })).find('[data-part="close"]').exists()).toBe(false)
    expect((await mountBanner({ variant: 'consent', dismissible: true })).find('[data-part="close"]').exists()).toBe(true)
    expect((await mountBanner()).find('[data-part="close"]').exists()).toBe(true)
  })

  it('publishes its height for its edge and takes it back when dismissed', async () => {
    const height = vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (this: HTMLElement) {
      return this.isConnected && !this.hidden ? 52 : 0
    })
    const style = document.documentElement.style
    const w = await mountBanner()
    expect(style.getPropertyValue('--ispa-banner-top')).toBe('52px')
    await w.get('[data-part="close"]').trigger('click')
    await Promise.resolve()
    expect(style.getPropertyValue('--ispa-banner-top')).toBe('')
    w.unmount()
    const bottom = await mountBanner({ variant: 'consent' })
    expect(style.getPropertyValue('--ispa-banner-bottom')).toBe('52px')
    bottom.unmount()
    height.mockRestore()
  })
})
