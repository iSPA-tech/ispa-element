import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { INetworkStatus, IspaElement } from '../src/index.ts'
import { expectContract } from './contract.ts'

const setOnline = (value: boolean) => Object.defineProperty(navigator, 'onLine', { value, configurable: true })
beforeEach(() => {
  vi.useFakeTimers()
  setOnline(true)
})
const mounted: Array<{ unmount: () => void }> = []
afterEach(() => {
  mounted.splice(0).forEach((w) => w.unmount())
  vi.useRealTimers()
  setOnline(true)
})

const mountIt = async (props: Record<string, unknown> = {}) => {
  const w = mount(INetworkStatus, { props, global: { plugins: [IspaElement] }, attachTo: document.body })
  mounted.push(w)
  await nextTick()
  return w
}
const go = async (type: 'online' | 'offline') => {
  window.dispatchEvent(new Event(type))
  await nextTick()
}

describe('INetworkStatus', () => {
  it('shows nothing while online, in a status element that is already in the page', async () => {
    const w = await mountIt()
    expect(w.attributes('role')).toBe('status')
    expect(w.attributes('data-state')).toBe('online')
    expect(w.find('[data-part="bar"]').exists()).toBe(false)
    expect(w.text()).toBe('')
  })

  it('shows the offline text while offline and the back-online text for 3 seconds after', async () => {
    const w = await mountIt()
    await go('offline')
    expect(w.attributes('data-state')).toBe('offline')
    expect(w.get('[data-part="message"]').text()).toBe('You are offline. Changes may not be saved.')
    await go('online')
    expect(w.attributes('data-state')).toBe('restored')
    expect(w.get('[data-part="message"]').text()).toBe('Back online')
    await vi.advanceTimersByTimeAsync(3_000)
    expect(w.attributes('data-state')).toBe('online')
    expect(w.find('[data-part="bar"]').exists()).toBe(false)
  })

  it('starts offline when the page loads offline', async () => {
    setOnline(false)
    const w = await mountIt()
    expect(w.attributes('data-state')).toBe('offline')
  })

  it('sits at the bottom with the safe area, or at the top', async () => {
    const w = await mountIt()
    await go('offline')
    expect(w.get('[data-part="bar"]').classes()).toContain('bottom-[calc(1rem+env(safe-area-inset-bottom))]')
    await w.setProps({ placement: 'top' })
    expect(w.get('[data-part="bar"]').classes()).toContain('top-4')
    expect(w.get('[data-part="bar"]').classes()).not.toContain('bottom-[calc(1rem+env(safe-area-inset-bottom))]')
  })

  it('has nothing to focus, and the dot is hidden from assistive technology', async () => {
    const w = await mountIt()
    await go('offline')
    expect(w.find('button, a, [tabindex]').exists()).toBe(false)
    expect(w.get('[data-part="dot"]').attributes('aria-hidden')).toBe('true')
  })

  it('stops listening when it is removed', async () => {
    const w = await mountIt()
    const seen = vi.spyOn(window, 'removeEventListener')
    w.unmount()
    expect(seen.mock.calls.map((c) => c[0])).toEqual(expect.arrayContaining(['online', 'offline']))
    seen.mockRestore()
  })

  it('matches its contract', () => {
    expectContract(INetworkStatus, 'network-status')
  })
})
