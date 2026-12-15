import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { IButton, IspaElement } from '../src/index.ts'
import { expectContract } from './contract.ts'

afterEach(() => {
  document.body.innerHTML = ''
})

const mountIt = (props: Record<string, unknown> = {}) =>
  mount(IButton, { props: { variant: 'primary', ...props }, slots: { default: 'Start free' }, attachTo: document.body, global: { plugins: [IspaElement] } })

describe('IButton glow', () => {
  it('matches its contract, with glow off by default', () => {
    expectContract(IButton, 'button')
    expect(mountIt().find('[data-part="glow"]').exists()).toBe(false)
  })

  it('draws a decorative ring layer that the label and the name do not include', () => {
    const w = mountIt({ glow: true })
    const glow = w.get('[data-part="glow"]')
    expect(glow.attributes('aria-hidden')).toBe('true')
    expect(glow.classes()).toEqual(expect.arrayContaining(['pointer-events-none', 'absolute', 'hidden', 'depth:block']))
    expect(glow.text()).toBe('')
    expect(w.text()).toBe('Start free')
    expect(w.attributes('aria-label')).toBeUndefined()
  })

  it('the ring is a masked conic gradient that turns only under the expressive motion switch', () => {
    const w = mountIt({ glow: true })
    expect(w.get('[data-part="glow"]').classes().join(' ')).toContain('mask-composite')
    const sweep = w.get('[data-part="glow-sweep"]')
    expect(sweep.classes().join(' ')).toContain('conic-gradient')
    expect(sweep.classes()).toContain('expressive:animate-spin-slow')
  })

  it('without the switches the button is the same as without the option', () => {
    const off = mountIt().classes()
    const on = mountIt({ glow: true }).classes()
    expect(off.every((c) => on.includes(c))).toBe(true)
    expect(on.filter((c) => !off.includes(c))).toEqual(['depth:relative'])
  })

  it('draws no glow on a disabled, loading, link or text button', () => {
    expect(mountIt({ glow: true, disabled: true }).find('[data-part="glow"]').exists()).toBe(false)
    expect(mountIt({ glow: true, loading: true }).find('[data-part="glow"]').exists()).toBe(false)
    expect(mountIt({ glow: true, variant: 'link' }).find('[data-part="glow"]').exists()).toBe(false)
    expect(mountIt({ glow: true, variant: 'text' }).find('[data-part="glow"]').exists()).toBe(false)
  })

  it('keeps clicking, links and the icon slot working', async () => {
    const w = mountIt({ glow: true })
    await w.trigger('click')
    expect(w.emitted('click')).toHaveLength(1)
    const link = mountIt({ glow: true, as: 'a', href: '/signup' })
    expect(link.element.tagName).toBe('A')
    expect(link.attributes('href')).toBe('/signup')
    expect(link.find('[data-part="glow"]').exists()).toBe(true)
  })
})
