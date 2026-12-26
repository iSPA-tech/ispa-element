import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { IAnnouncementPill, IspaElement } from '../src/index.ts'
import { expectContract } from './contract.ts'

const mountIt = (props: Record<string, unknown> = {}, text = 'Element 2026.12 is out') =>
  mount(IAnnouncementPill, { props: { href: '/releases', ...props }, slots: { default: text }, global: { plugins: [IspaElement] } })

describe('IAnnouncementPill', () => {
  it('is one link with the text, the badge and an arrow that assistive technology skips', () => {
    const w = mountIt({ badge: 'New' })
    expect(w.element.tagName).toBe('A')
    expect(w.attributes('href')).toBe('/releases')
    expect(w.get('[data-part="badge"]').text()).toBe('New')
    expect(w.get('[data-part="text"]').text()).toBe('Element 2026.12 is out')
    expect(w.get('[data-part="arrow"]').attributes('aria-hidden')).toBe('true')
    expect(w.findAll('a')).toHaveLength(1)
  })

  it('without a badge there is no chip', () => {
    expect(mountIt().find('[data-part="badge"]').exists()).toBe(false)
  })

  it('tone picks the colours, primary by default', () => {
    expect(mountIt().classes()).toContain('bg-primary-soft')
    const neutral = mountIt({ tone: 'neutral' })
    expect(neutral.classes()).toContain('bg-surface')
    expect(neutral.classes()).not.toContain('bg-primary-soft')
  })

  it('the text is cut with an ellipsis: one line, two on a phone', () => {
    const text = mountIt().get('[data-part="text"]').classes()
    expect(text).toEqual(expect.arrayContaining(['max-sm:line-clamp-2', 'sm:truncate', 'min-w-0']))
    expect(mountIt().classes()).toContain('max-w-full')
  })

  it('the arrow moves forward on hover and focus and turns around in right-to-left pages', () => {
    const arrow = mountIt().get('[data-part="arrow"]').classes()
    expect(arrow).toEqual(expect.arrayContaining(['group-hover:translate-x-0.5', 'group-focus-visible:translate-x-0.5', 'rtl:-scale-x-100', 'rtl:group-hover:-translate-x-0.5']))
  })

  it('the sheen exists only under the expressive switch and is hidden from assistive technology', () => {
    const sheen = mountIt().get('[data-part="sheen"]')
    expect(sheen.attributes('aria-hidden')).toBe('true')
    expect(sheen.classes()).toEqual(expect.arrayContaining(['hidden', 'expressive:block', 'expressive:animate-pill-sheen']))
  })

  it('has a visible focus ring', () => {
    expect(mountIt().classes()).toContain('focus-visible:outline-focus')
  })

  it('takes Vietnamese text with diacritics as it is', () => {
    expect(mountIt({}, 'Bản mới đã sẵn sàng').get('[data-part="text"]').text()).toBe('Bản mới đã sẵn sàng')
  })

  it('matches its contract', () => {
    expectContract(IAnnouncementPill, 'announcement-pill')
  })

  it('may grow to two lines on a phone', () => {
    expect(mountIt().classes()).toEqual(expect.arrayContaining(['min-h-8', 'sm:h-8']))
  })
})
