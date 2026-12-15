import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ICard, IspaElement } from '../src/index.ts'
import { expectContract } from './contract.ts'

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

const mountIt = (props: Record<string, unknown> = {}) =>
  mount(ICard, { props: { title: 'Delivery', ...props }, slots: { default: 'Ships in two days.' }, attachTo: document.body, global: { plugins: [IspaElement] } })
const move = (w: ReturnType<typeof mountIt>, clientX: number, clientY: number) => {
  const el = w.element as HTMLElement
  el.getBoundingClientRect = () => ({ left: 100, top: 50, width: 300, height: 200, right: 400, bottom: 250, x: 100, y: 50, toJSON() {} })
  el.dispatchEvent(new MouseEvent('pointermove', { clientX, clientY, bubbles: true }))
}

describe('ICard spotlight', () => {
  it('matches its contract, with spotlight off by default', () => {
    expectContract(ICard, 'card')
    expect(mountIt().find('[data-part="spotlight"]').exists()).toBe(false)
  })

  it('renders a decorative overlay inside the card, before the title bar', () => {
    const w = mountIt({ spotlight: true })
    const overlay = w.get('[data-part="spotlight"]')
    expect(overlay.attributes('aria-hidden')).toBe('true')
    expect(overlay.classes()).toEqual(expect.arrayContaining(['pointer-events-none', 'absolute', 'inset-0', '-z-10']))
    expect(w.element.firstElementChild).toBe(overlay.element)
    expect(overlay.text()).toBe('')
    expect(w.get('[data-part="body"]').text()).toBe('Ships in two days.')
  })

  it('shows only under the expressive motion switch on a fine pointer, and fades in on hover', () => {
    const classes = mountIt({ spotlight: true }).get('[data-part="spotlight"]').classes()
    expect(classes).toContain('hidden')
    expect(classes).toContain('expressive:pointer-fine:block')
    expect(classes).toContain('opacity-0')
    expect(classes).toContain('group-hover/card:opacity-100')
    expect(classes).toContain('transition-opacity')
    expect(classes).toContain('duration-200')
  })

  it('has a glow and a border highlight that read the pointer position', () => {
    const w = mountIt({ spotlight: true })
    expect(w.get('[data-part="spotlight-glow"]').classes().join(' ')).toContain('var(--x')
    expect(w.get('[data-part="spotlight-ring"]').classes().join(' ')).toContain('var(--x')
  })

  it('without the motion switch the card is the same as without the option', () => {
    const off = mountIt().classes()
    const on = mountIt({ spotlight: true }).classes()
    const added = on.filter((c) => !off.includes(c))
    expect(off.every((c) => on.includes(c))).toBe(true)
    expect(added.every((c) => c.startsWith('expressive:') || c === 'group/card')).toBe(true)
    expect(added).toEqual(expect.arrayContaining(['expressive:relative', 'expressive:isolate', 'expressive:overflow-hidden']))
  })

  it('follows the pointer while the option is on, and stops when it is turned off', async () => {
    const w = mountIt({ spotlight: true })
    move(w, 160, 90)
    expect((w.element as HTMLElement).style.getPropertyValue('--x')).toBe('60px')
    expect((w.element as HTMLElement).style.getPropertyValue('--y')).toBe('40px')
    await w.setProps({ spotlight: false })
    expect((w.element as HTMLElement).style.getPropertyValue('--x')).toBe('')
    move(w, 200, 120)
    expect((w.element as HTMLElement).style.getPropertyValue('--x')).toBe('')
    expect(w.find('[data-part="spotlight"]').exists()).toBe(false)
  })

  it('does not follow without the option', () => {
    const w = mountIt()
    move(w, 160, 90)
    expect((w.element as HTMLElement).style.getPropertyValue('--x')).toBe('')
  })

  it('a loading card keeps its spotlight and its busy state', () => {
    const w = mountIt({ spotlight: true, loading: true })
    expect(w.attributes('aria-busy')).toBe('true')
    expect(w.find('[data-part="spotlight"]').exists()).toBe(true)
  })
})
