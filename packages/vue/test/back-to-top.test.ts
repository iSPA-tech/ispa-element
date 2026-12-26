import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { IBackToTop, IspaElement } from '../src/index.ts'
import { expectContract } from './contract.ts'

const scrollTo = vi.fn()
const setScroll = (y: number, height = 3000) => {
  Object.defineProperty(window, 'scrollY', { value: y, configurable: true })
  Object.defineProperty(window, 'innerHeight', { value: 800, configurable: true })
  Object.defineProperty(document.documentElement, 'scrollHeight', { value: height, configurable: true })
  window.dispatchEvent(new Event('scroll'))
}
beforeEach(() => {
  scrollTo.mockReset()
  window.scrollTo = scrollTo as unknown as typeof window.scrollTo
  vi.stubGlobal('requestAnimationFrame', (fn: () => void) => {
    fn()
    return 1
  })
  vi.stubGlobal('cancelAnimationFrame', () => {})
  document.body.innerHTML = '<main><a id="first" href="/x">First</a></main>'
  setScroll(0)
})
afterEach(() => {
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

const mountIt = (props: Record<string, unknown> = {}) =>
  mount(IBackToTop, { props, attachTo: document.body, global: { plugins: [IspaElement] } })

describe('IBackToTop', () => {
  it('starts hidden: out of the tab order and out of the accessibility tree', () => {
    const w = mountIt()
    const button = w.get('button')
    expect(button.attributes('type')).toBe('button')
    expect(button.attributes('data-state')).toBe('hidden')
    expect(button.attributes('tabindex')).toBe('-1')
    expect(button.attributes('aria-hidden')).toBe('true')
  })

  it('shows once the page is scrolled past the threshold and hides again above it', async () => {
    const w = mountIt({ threshold: 400 })
    setScroll(300)
    await w.vm.$nextTick()
    expect(w.get('button').attributes('data-state')).toBe('hidden')
    setScroll(401)
    await w.vm.$nextTick()
    const button = w.get('button')
    expect(button.attributes('data-state')).toBe('shown')
    expect(button.attributes('tabindex')).toBeUndefined()
    expect(button.attributes('aria-hidden')).toBeUndefined()
    setScroll(100)
    await w.vm.$nextTick()
    expect(w.get('button').attributes('data-state')).toBe('hidden')
  })

  it('stays hidden on a page that cannot scroll', async () => {
    const w = mountIt({ threshold: 0 })
    setScroll(0, 700)
    await w.vm.$nextTick()
    expect(w.get('button').attributes('data-state')).toBe('hidden')
  })

  it('is named from the string and overridable by label', () => {
    expect(mountIt().get('button').attributes('aria-label')).toBe('Back to top')
    expect(mountIt({ label: 'Lên đầu trang' }).get('button').attributes('aria-label')).toBe('Lên đầu trang')
  })

  it('a click scrolls to the top and moves focus into the page', async () => {
    const w = mountIt()
    setScroll(900)
    await w.vm.$nextTick()
    await w.get('button').trigger('click')
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' })
    expect(document.activeElement?.tagName).toBe('MAIN')
  })

  it('position start puts it on the start side', () => {
    expect(mountIt().get('button').classes()).toContain('end-4')
    expect(mountIt({ position: 'start' }).get('button').classes()).toContain('start-4')
  })

  it('draws the ring only with progress, and it follows the page', async () => {
    expect(mountIt().find('[data-part="ring"]').exists()).toBe(false)
    const w = mountIt({ progress: true })
    setScroll(1100, 3000)
    await w.vm.$nextTick()
    const bar = w.get('[data-part="ring-bar"]')
    expect(bar.attributes('style')).toContain('stroke-dashoffset: 50')
  })

  it('sits above a float button on its own side through the offset variable', () => {
    expect(mountIt().get('button').classes()).toContain('bottom-[calc(1rem+var(--ispa-float-offset-end,0px)+var(--ispa-banner-bottom,0px)+var(--ispa-action-bar-offset,0px)+var(--ispa-network-offset,0px))]')
    expect(mountIt({ position: 'start' }).get('button').classes()).toContain('bottom-[calc(1rem+var(--ispa-float-offset-start,0px)+var(--ispa-banner-bottom,0px)+var(--ispa-action-bar-offset,0px)+var(--ispa-network-offset,0px))]')
  })

  it('matches its contract', () => {
    expectContract(IBackToTop, 'back-to-top')
  })
})
