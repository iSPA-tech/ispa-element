import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { IToc, IspaElement } from '../src/index.ts'
import { expectContract } from './contract.ts'

type Entry = { target: Element; isIntersecting: boolean; boundingClientRect: { top: number }; rootBounds: { top: number } }
let fire: (entries: Entry[]) => void = () => {}
let reduce = false
beforeEach(() => {
  reduce = false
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
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: reduce && query.includes('reduce'), media: query, addEventListener() {}, removeEventListener() {} }))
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
  mount(IToc, { props: { items, layout: 'chips', ...props }, attachTo: document.body, global: { plugins: [IspaElement] } })
const seen = (id: string, top: number, intersecting = false): Entry => ({ target: document.getElementById(id)!, isIntersecting: intersecting, boundingClientRect: { top }, rootBounds: { top: 0 } })

describe('IToc chips', () => {
  it('list is the default layout and has no strip, no sticky class', () => {
    const w = mountToc({ layout: undefined })
    expect(w.find('[data-layout]').exists()).toBe(false)
    expect(w.find('[aria-expanded]').exists()).toBe(true)
    expect(w.get('nav').classes()).not.toContain('sticky')
    expectContract(IToc, 'toc')
  })

  it('renders one real link for each item in a horizontal strip, with no narrow-screen button and no title line', () => {
    const w = mountToc()
    expect(w.get('nav').attributes('data-layout')).toBe('chips')
    expect(w.get('nav').attributes('aria-label')).toBe('On this page')
    expect(w.findAll('a').map((a) => a.attributes('href'))).toEqual(['#intro', '#setup', '#keys'])
    expect(w.find('button').exists()).toBe(false)
    expect(w.find('[aria-expanded]').exists()).toBe(false)
    expect(w.find('[data-part="title"]').exists()).toBe(false)
    const strip = w.get('[data-part="list"]')
    expect(strip.classes()).toEqual(expect.arrayContaining(['overflow-x-auto', 'relative', '[scrollbar-width:none]', '[&::-webkit-scrollbar]:hidden']))
    expect(strip.classes()).not.toContain('hidden')
    expect(w.get('ol').classes()).toEqual(expect.arrayContaining(['flex', 'gap-2']))
  })

  it('chips keep a visible focus ring that the strip does not cut off', () => {
    const link = mountToc().get('a')
    expect(link.classes()).toEqual(expect.arrayContaining(['focus-visible:outline-2', 'focus-visible:-outline-offset-2', 'focus-visible:outline-focus', 'rounded-full', 'whitespace-nowrap']))
  })

  it('marks the chip being read with aria-current location, as the list does', async () => {
    const w = mountToc()
    fire([seen('intro', -400), seen('setup', 60, true), seen('keys', 900)])
    await nextTick()
    expect(w.findAll('a').map((a) => a.attributes('aria-current'))).toEqual([undefined, 'location', undefined])
    expect(w.emitted('update:modelValue')?.at(-1)).toEqual(['setup'])
    expect(w.findAll('a')[1]!.classes()).toContain('aria-[current=location]:bg-primary-soft')
  })

  it('sticky sticks the row to the top, only with chips', () => {
    expect(mountToc({ sticky: true }).get('nav').classes()).toEqual(expect.arrayContaining(['sticky', 'top-[calc(var(--ispa-banner-top,0px)+var(--ispa-header-offset,0px))]', 'bg-surface']))
    expect(mountToc({ sticky: false }).get('nav').classes()).not.toContain('sticky')
    expect(mountToc({ sticky: true, layout: 'list' }).get('nav').classes()).not.toContain('sticky')
  })

  it('scrolls the strip, not the page, to show the active chip', async () => {
    const w = mountToc()
    const strip = w.get('[data-part="list"]').element as HTMLElement
    Object.defineProperties(strip, { clientWidth: { value: 200 }, scrollWidth: { value: 900 } })
    const chips = w.findAll('a').map((a) => a.element as HTMLElement)
    chips.forEach((chip, i) => Object.defineProperties(chip, { offsetLeft: { value: 100 + i * 150 }, offsetWidth: { value: 120 } }))
    const scrollTo = vi.fn()
    strip.scrollTo = scrollTo as never
    fire([seen('intro', -400), seen('setup', -300), seen('keys', 60, true)])
    await nextTick()
    await nextTick()
    // The last chip ends at 520: the strip moves right to 520 + 8 - 200.
    expect(scrollTo).toHaveBeenCalledWith({ left: 328, behavior: 'smooth' })
    expect(Element.prototype.scrollIntoView).not.toHaveBeenCalled()
  })

  it('moves the strip at once under reduced motion', async () => {
    reduce = true
    const w = mountToc()
    const strip = w.get('[data-part="list"]').element as HTMLElement
    Object.defineProperties(strip, { clientWidth: { value: 200 }, scrollWidth: { value: 900 } })
    w.findAll('a').forEach((a, i) => Object.defineProperties(a.element, { offsetLeft: { value: 100 + i * 150 }, offsetWidth: { value: 120 } }))
    const scrollTo = vi.fn()
    strip.scrollTo = scrollTo as never
    fire([seen('intro', -400), seen('setup', -300), seen('keys', 60, true)])
    await nextTick()
    await nextTick()
    expect(scrollTo).toHaveBeenCalledWith({ left: 328, behavior: 'auto' })
  })

  it('a click goes to the heading and marks the chip', async () => {
    const w = mountToc()
    await w.findAll('a')[1]!.trigger('click')
    expect(Element.prototype.scrollIntoView).toHaveBeenCalled()
    expect(w.findAll('a')[1]!.attributes('aria-current')).toBe('location')
  })

  it('draws nothing with no items', () => {
    expect(mountToc({ items: [] }).find('nav').exists()).toBe(false)
  })

  it('says on which side of the row more chips are', async () => {
    const w = mountToc()
    await nextTick()
    const row = w.get('[data-part="list"]').element as HTMLElement
    Object.defineProperty(row, 'scrollWidth', { value: 600, configurable: true })
    Object.defineProperty(row, 'clientWidth', { value: 300, configurable: true })
    row.scrollLeft = 0
    row.dispatchEvent(new Event('scroll'))
    expect(row.getAttribute('data-more')).toBe('right')
    row.scrollLeft = 300
    row.dispatchEvent(new Event('scroll'))
    expect(row.getAttribute('data-more')).toBe('left')
  })
})
