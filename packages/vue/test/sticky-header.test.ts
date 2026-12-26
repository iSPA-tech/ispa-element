import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { IStickyHeader, IspaElement } from '../src/index.ts'
import { expectContract } from './contract.ts'

const setScroll = (y: number) => {
  Object.defineProperty(window, 'scrollY', { value: y, configurable: true })
  Object.defineProperty(window, 'innerHeight', { value: 800, configurable: true })
  Object.defineProperty(document.documentElement, 'scrollHeight', { value: 3000, configurable: true })
  window.dispatchEvent(new Event('scroll'))
}
beforeEach(() => {
  vi.stubGlobal('requestAnimationFrame', (fn: () => void) => {
    fn()
    return 1
  })
  vi.stubGlobal('cancelAnimationFrame', () => {})
  setScroll(0)
})
afterEach(() => {
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

const slots = { default: '<a href="/">Home</a><details><summary>Menu</summary><a href="/x">X</a></details>' }
const mountIt = (props: Record<string, unknown> = {}) => mount(IStickyHeader, { props, slots, attachTo: document.body, global: { plugins: [IspaElement] } })
const state = (w: ReturnType<typeof mountIt>) => w.attributes('data-state')

describe('IStickyHeader', () => {
  it('is a sticky header element with its slot, in the top state', () => {
    const w = mountIt()
    expect(w.element.tagName).toBe('HEADER')
    expect(w.classes()).toContain('sticky')
    expect(w.classes()).toContain('top-[var(--ispa-banner-top,0px)]')
    expect(w.text()).toContain('Home')
    expect(state(w)).toBe('top')
  })

  it('renders as the element given by as', () => {
    expect(mountIt({ as: 'nav' }).element.tagName).toBe('NAV')
  })

  it('pins before the offset, hides on the way down past it and shows on the way up', async () => {
    const w = mountIt()
    setScroll(30)
    await w.vm.$nextTick()
    expect(state(w)).toBe('pinned')
    setScroll(300)
    await w.vm.$nextTick()
    expect(state(w)).toBe('hidden')
    setScroll(260)
    await w.vm.$nextTick()
    expect(state(w)).toBe('pinned')
    setScroll(0)
    await w.vm.$nextTick()
    expect(state(w)).toBe('top')
  })

  it('offset moves the point where hiding starts', async () => {
    const w = mountIt({ offset: 500 })
    setScroll(300)
    await w.vm.$nextTick()
    expect(state(w)).toBe('pinned')
    setScroll(600)
    await w.vm.$nextTick()
    expect(state(w)).toBe('hidden')
  })

  it('hide off never hides', async () => {
    const w = mountIt({ hide: false })
    setScroll(900)
    await w.vm.$nextTick()
    expect(state(w)).toBe('pinned')
  })

  it('focus moving into a hidden header shows it at once and keeps it while focus is inside', async () => {
    const w = mountIt()
    setScroll(300)
    await w.vm.$nextTick()
    expect(state(w)).toBe('hidden')
    w.get('a').element.focus()
    await w.vm.$nextTick()
    expect(state(w)).toBe('pinned')
    setScroll(600)
    await w.vm.$nextTick()
    expect(state(w)).toBe('pinned')
  })

  it('an open details inside keeps it shown', async () => {
    const w = mountIt()
    setScroll(300)
    await w.vm.$nextTick()
    ;(w.get('details').element as HTMLDetailsElement).open = true
    setScroll(600)
    await w.vm.$nextTick()
    expect(state(w)).toBe('pinned')
  })

  it('elevate adds the border and shadow classes for the scrolled states, and off leaves them out', () => {
    expect(mountIt().classes().join(' ')).toContain('not-data-[state=top]:shadow-md')
    expect(mountIt({ elevate: false }).classes().join(' ')).not.toContain('shadow')
  })

  it('matches its contract', () => {
    expectContract(IStickyHeader, 'sticky-header')
  })

  it('publishes its height while shown, and nothing while it has slid away', async () => {
    const height = vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (this: HTMLElement) {
      return this.isConnected && !this.hidden ? 56 : 0
    })
    const w = mountIt()
    const offset = () => document.documentElement.style.getPropertyValue('--ispa-header-offset')
    expect(offset()).toBe('56px')
    setScroll(300)
    await w.vm.$nextTick()
    await Promise.resolve()
    expect(offset()).toBe('')
    w.unmount()
    height.mockRestore()
  })
})
