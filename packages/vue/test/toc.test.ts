import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { IToc, IspaElement } from '../src/index.ts'
import { expectContract } from './contract.ts'

type Entry = { target: Element; isIntersecting: boolean; boundingClientRect: { top: number }; rootBounds: { top: number } }
let fire: (entries: Entry[]) => void = () => {}
beforeEach(() => {
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(cb: (entries: Entry[]) => void) {
        fire = cb
      }
      observe() {}
      disconnect() {}
    },
  )
  document.body.innerHTML = '<h2 id="intro">Intro</h2><h2 id="setup">Setup</h2><h3 id="keys">Keys</h3>'
  Element.prototype.scrollIntoView = vi.fn()
})
afterEach(() => {
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

const items = [
  { id: 'intro', label: 'Intro' },
  { id: 'setup', label: 'Setup' },
  { id: 'keys', label: 'Keys', level: 3 as const },
]
const mountToc = (props: Record<string, unknown> = {}) =>
  mount(IToc, { props: { items, ...props }, attachTo: document.body, global: { plugins: [IspaElement] } })
const seen = (id: string, top: number, intersecting = false): Entry => ({ target: document.getElementById(id)!, isIntersecting: intersecting, boundingClientRect: { top }, rootBounds: { top: 0 } })

describe('IToc', () => {
  it('renders real anchors in order with level indentation', () => {
    const w = mountToc()
    const links = w.findAll('a')
    expect(links.map((a) => a.attributes('href'))).toEqual(['#intro', '#setup', '#keys'])
    expect(links.map((a) => a.text())).toEqual(['Intro', 'Setup', 'Keys'])
    expect(links[2]!.classes().join(' ')).toContain('pl-6')
    expect(links[0]!.classes().join(' ')).not.toContain('pl-6')
    expect(w.get('nav').attributes('aria-label')).toBe('On this page')
  })

  it('the title can be set', () => {
    expect(mountToc({ title: 'Contents' }).get('nav').attributes('aria-label')).toBe('Contents')
  })

  it('the active link has aria-current location', async () => {
    const w = mountToc()
    fire([seen('intro', -400), seen('setup', 60, true), seen('keys', 900)])
    await w.vm.$nextTick()
    const links = w.findAll('a')
    expect(links[1]!.attributes('aria-current')).toBe('location')
    expect(links[0]!.attributes('aria-current')).toBeUndefined()
    expect(w.emitted('update:modelValue')?.at(-1)).toEqual(['setup'])
  })

  it('the first link is current before any heading reaches the line', async () => {
    const w = mountToc()
    fire([seen('intro', 700), seen('setup', 1500), seen('keys', 2500)])
    await w.vm.$nextTick()
    expect(w.findAll('a')[0]!.attributes('aria-current')).toBe('location')
  })

  it('click scrolls, updates modelValue and the address bar, and does not follow the link', async () => {
    const w = mountToc()
    const event = new MouseEvent('click', { bubbles: true, cancelable: true })
    w.findAll('a')[2]!.element.dispatchEvent(event)
    await w.vm.$nextTick()
    expect(event.defaultPrevented).toBe(true)
    expect(Element.prototype.scrollIntoView).toHaveBeenCalled()
    expect(w.emitted('update:modelValue')?.at(-1)).toEqual(['keys'])
    expect(window.location.hash).toBe('#keys')
  })

  it('the toggle button controls aria-expanded and the list', async () => {
    const w = mountToc()
    const button = w.get('button')
    const list = w.get('[data-part="list"]')
    expect(button.attributes('aria-expanded')).toBe('false')
    expect(button.attributes('aria-controls')).toBe(list.attributes('id'))
    expect(list.classes()).toContain('hidden')
    expect(list.classes()).toContain('lg:block')
    await button.trigger('click')
    expect(button.attributes('aria-expanded')).toBe('true')
    expect(list.classes()).not.toContain('hidden')
  })

  it('items empty renders nothing', () => {
    expect(mountToc({ items: [] }).html()).toBe('<!--v-if-->')
  })

  it('matches its contract', () => {
    expectContract(IToc, 'toc')
  })

  it('the narrow-screen toggle is named for what it holds, open or closed', () => {
    expect(mount(IToc, { props: { items }, global: { plugins: [IspaElement] } }).get('button').text()).toBe('On this page')
  })
})
