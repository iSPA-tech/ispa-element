import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { IReadingProgress, IspaElement } from '../src/index.ts'
import { expectContract } from './contract.ts'

const setScroll = (y: number, height = 2000) => {
  Object.defineProperty(window, 'scrollY', { value: y, configurable: true })
  Object.defineProperty(window, 'innerHeight', { value: 800, configurable: true })
  Object.defineProperty(document.documentElement, 'scrollHeight', { value: height, configurable: true })
  window.dispatchEvent(new Event('scroll'))
}
beforeEach(() => {
  vi.stubGlobal('requestAnimationFrame', (fn: () => void) => {
    fn()
    return 1
  })
  vi.stubGlobal('cancelAnimationFrame', () => {})
  document.body.innerHTML = ''
  setScroll(0)
})
afterEach(() => {
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

const mountIt = (props: Record<string, unknown> = {}) => mount(IReadingProgress, { props, attachTo: document.body, global: { plugins: [IspaElement] } })
const scale = (w: ReturnType<typeof mountIt>) => w.get('[data-part="bar"]').attributes('style')

describe('IReadingProgress', () => {
  it('is decorative: hidden from assistive technology and fixed to the top', () => {
    const w = mountIt()
    expect(w.attributes('aria-hidden')).toBe('true')
    expect(w.classes()).toContain('fixed')
    expect(w.classes()).toContain('top-0')
    expect(w.classes()).not.toContain('bottom-0')
  })

  it('bottom position fixes it to the bottom', () => {
    const w = mountIt({ position: 'bottom' })
    expect(w.classes()).toContain('bottom-0')
    expect(w.classes()).not.toContain('top-0')
  })

  it('fills with the page progress', async () => {
    const w = mountIt()
    expect(scale(w)).toContain('scaleX(0)')
    setScroll(600)
    await w.vm.$nextTick()
    expect(scale(w)).toContain('scaleX(0.5)')
    setScroll(1200)
    await w.vm.$nextTick()
    expect(scale(w)).toContain('scaleX(1)')
  })

  it('stays empty on a page that cannot scroll', async () => {
    const w = mountIt()
    setScroll(0, 700)
    await w.vm.$nextTick()
    expect(scale(w)).toContain('scaleX(0)')
    expect(scale(w)).not.toContain('NaN')
  })

  it('measures progress through the target element', async () => {
    document.body.innerHTML = '<article id="post"></article>'
    const post = document.getElementById('post')!
    let top = 100
    post.getBoundingClientRect = () => ({ top, bottom: top + 2000, height: 2000, left: 0, right: 0, width: 0, x: 0, y: top, toJSON: () => ({}) })
    const w = mountIt({ target: '#post' })
    expect(scale(w)).toContain('scaleX(0)')
    top = -600
    window.dispatchEvent(new Event('scroll'))
    await w.vm.$nextTick()
    expect(scale(w)).toContain('scaleX(0.5)')
  })

  it('a selector that matches nothing measures the page', async () => {
    const w = mountIt({ target: '#ghost' })
    setScroll(600)
    await w.vm.$nextTick()
    expect(scale(w)).toContain('scaleX(0.5)')
  })

  it('takes the colour, and falls back to primary for an unknown one', () => {
    expect(mountIt().get('[data-part="bar"]').classes()).toContain('bg-primary')
    expect(mountIt({ color: 'success' }).get('[data-part="bar"]').classes()).toContain('bg-success')
    expect(mountIt({ color: 'pink' }).get('[data-part="bar"]').classes()).toContain('bg-primary')
  })

  it('matches its contract', () => {
    expectContract(IReadingProgress, 'reading-progress')
  })
})
