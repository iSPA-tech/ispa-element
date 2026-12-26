import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { ILogoMarquee, IspaElement } from '../src/index.ts'
import { expectContract } from './contract.ts'

const mountMarquee = (props: Record<string, unknown> = {}) =>
  mount(ILogoMarquee, {
    props,
    slots: { default: '<img src="/a.svg" alt="Acme" /><img src="/b.svg" alt="Globex" />' },
    attachTo: document.body,
    global: { plugins: [IspaElement] },
  })

describe('ILogoMarquee', () => {
  it('is a static grid by default: one track, no button, no animation class', () => {
    const w = mountMarquee()
    expect(w.findAll('[data-part="track"]')).toHaveLength(1)
    expect(w.find('button').exists()).toBe(false)
    expect(w.html()).not.toContain('animate-marquee')
    expect(w.findAll('img')).toHaveLength(2)
  })

  it('autoplay renders a second aria-hidden inert copy', () => {
    const w = mountMarquee({ autoplay: true })
    const copies = w.findAll('[data-part="copy"]')
    expect(copies).toHaveLength(2)
    expect(copies[0]!.attributes('aria-hidden')).toBeUndefined()
    expect(copies[1]!.attributes('aria-hidden')).toBe('true')
    expect(copies[1]!.attributes('inert')).toBeDefined()
    expect(w.get('[data-part="track"]').classes().join(' ')).toContain('motion-safe:animate-marquee')
  })

  it('the pause button toggles data-paused, its name', async () => {
    const w = mountMarquee({ autoplay: true })
    const button = w.get('button')
    expect(w.attributes('data-paused')).toBe('false')
    expect(button.attributes('aria-pressed')).toBeUndefined()
    expect(button.attributes('aria-label')).toBe('Pause')
    await button.trigger('click')
    expect(w.attributes('data-paused')).toBe('true')
    expect(button.attributes('aria-pressed')).toBeUndefined()
    expect(button.attributes('aria-label')).toBe('Play')
  })

  it('direction right reverses the animation', () => {
    expect(mountMarquee({ autoplay: true, direction: 'right' }).get('[data-part="track"]').classes()).toContain('[animation-direction:reverse]')
    expect(mountMarquee({ autoplay: true }).get('[data-part="track"]').classes()).not.toContain('[animation-direction:reverse]')
  })

  it('pauseOnHover off drops the hover pause', () => {
    expect(mountMarquee({ autoplay: true }).get('[data-part="track"]').classes().join(' ')).toContain('hover:[animation-play-state:paused]')
    expect(mountMarquee({ autoplay: true, pauseOnHover: false }).get('[data-part="track"]').classes().join(' ')).not.toContain('hover:[animation-play-state:paused]')
  })

  it('duration is set as a custom property', () => {
    expect(mountMarquee({ autoplay: true, duration: 25 }).get('[data-part="track"]').attributes('style')).toContain('--marquee-duration: 25s')
  })

  it('label sets aria-label on the region', () => {
    const w = mountMarquee({ label: 'Our customers' })
    expect(w.attributes('role')).toBe('region')
    expect(w.attributes('aria-label')).toBe('Our customers')
    expect(mountMarquee().attributes('role')).toBeUndefined()
  })

  it('custom pause and play labels are used', async () => {
    const w = mountMarquee({ autoplay: true, pauseLabel: 'Dừng', playLabel: 'Chạy' })
    expect(w.get('button').attributes('aria-label')).toBe('Dừng')
    await w.get('button').trigger('click')
    expect(w.get('button').attributes('aria-label')).toBe('Chạy')
  })

  it('matches its contract', () => {
    expectContract(ILogoMarquee, 'logo-marquee')
  })

  it('pauses for focus inside the track only, so Play on the focused button starts it again', () => {
    const classes = mountMarquee({ autoplay: true }).get('[data-part="track"]').classes()
    expect(classes).toContain('has-[:focus-visible]:[animation-play-state:paused]')
    expect(classes.join(' ')).not.toContain('group-focus-within')
  })

  it('repeats the logos until one copy fills the track, at the same speed', async () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      return { width: this.dataset.part === 'set' ? 252 : 1000 } as DOMRect
    })
    const w = mountMarquee({ autoplay: true, duration: 20 })
    await nextTick()
    const copies = w.findAll('[data-part="copy"]')
    expect(copies[0]!.findAll('img')).toHaveLength(8)
    expect(copies[1]!.findAll('img')).toHaveLength(8)
    // The repeats are not read out again.
    expect(copies[0]!.findAll('[data-part="set"][aria-hidden="true"]')).toHaveLength(3)
    expect(w.get('[data-part="track"]').attributes('style')).toContain('--marquee-duration: 80s')
    vi.restoreAllMocks()
  })
})
