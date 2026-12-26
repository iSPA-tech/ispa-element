import { mount } from '@vue/test-utils'
import { createSSRApp, h, nextTick } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ITicker, IspaElement } from '../src/index.ts'
import { expectContract } from './contract.ts'

const items = [
  { label: 'Admissions open', href: '/admissions', meta: '12/12' },
  { label: 'Holiday schedule', meta: '10/12' },
  { label: 'New course list', href: '/courses' },
]
const mounted: Array<{ unmount: () => void }> = []
const mountTicker = (props: Record<string, unknown> = {}) => {
  const w = mount(ITicker, { props: { items, ...props }, attachTo: document.body, global: { plugins: [IspaElement] } })
  mounted.push(w)
  return w
}
const reduced = (on: boolean) =>
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: on && query.includes('reduce'), media: query, addEventListener() {}, removeEventListener() {} }))
afterEach(() => {
  mounted.splice(0).forEach((w) => w.unmount())
  vi.unstubAllGlobals()
  Object.defineProperty(document, 'hidden', { value: false, configurable: true })
})

describe('ITicker', () => {
  it('renders each item once in the first copy: dated links and plain items', () => {
    const w = mountTicker({ autoplay: false })
    const copy = w.get('[data-part="copy"]')
    expect(copy.findAll('li')).toHaveLength(3)
    expect(copy.findAll('a').map((a) => a.attributes('href'))).toEqual(['/admissions', '/courses'])
    expect(copy.findAll('[data-part="meta"]').map((m) => m.text())).toEqual(['12/12', '10/12'])
    expect(copy.findAll('li')[1]!.find('a').exists()).toBe(false)
  })

  it('names the region from the title, or from the string when there is no title', () => {
    expect(mountTicker({ title: 'Tin mới' }).get('[role="region"]').attributes('aria-label')).toBe('Tin mới')
    expect(mountTicker({ title: 'Tin mới' }).get('[data-part="title"]').text()).toBe('Tin mới')
    const plain = mountTicker()
    expect(plain.get('[role="region"]').attributes('aria-label')).toBe('Latest news')
    expect(plain.find('[data-part="title"]').exists()).toBe(false)
  })

  it('writes the loop as a second aria-hidden inert copy and shows a pause button once the page runs', async () => {
    const w = mountTicker()
    await nextTick()
    const copies = w.findAll('[data-part="copy"]')
    expect(copies).toHaveLength(2)
    expect(copies[1]!.attributes('aria-hidden')).toBe('true')
    // The copy is on screen too: its links take a press but not the Tab key.
    expect(copies[1]!.attributes('inert')).toBeUndefined()
    expect(copies[1]!.findAll('a').map((a) => a.attributes('tabindex'))).toEqual(['-1', '-1'])
    expect(w.attributes('data-loop')).toBe('true')
    expect(w.get('[data-part="track"]').classes().join(' ')).toContain('animate-marquee')
    // jsdom measures every box as 0 wide, so no pace is written until a width is known.
    expect(w.get('[data-part="track"]').attributes('style') ?? '').not.toContain('--marquee-duration')
    expect(w.find('[data-part="pause-button"]').exists()).toBe(true)
  })

  it('without a duration the loop lasts as long as one copy takes to pass at speed', async () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ width: 600 } as DOMRect)
    const w = mountTicker()
    await nextTick()
    expect(w.get('[data-part="track"]').attributes('style')).toContain('--marquee-duration: 10s')
    const slow = mountTicker({ speed: 30 })
    await nextTick()
    expect(slow.get('[data-part="track"]').attributes('style')).toContain('--marquee-duration: 20s')
    vi.restoreAllMocks()
  })

  it('duration sets the length of one loop', async () => {
    const w = mountTicker({ duration: 12 })
    await nextTick()
    expect(w.get('[data-part="track"]').attributes('style')).toContain('--marquee-duration: 12s')
  })

  it('the pause button pauses and plays, and its name follows', async () => {
    const w = mountTicker()
    await nextTick()
    const button = w.get('[data-part="pause-button"]')
    expect(button.attributes('aria-label')).toBe('Pause')
    await button.trigger('click')
    expect(w.attributes('data-paused')).toBe('true')
    expect(button.attributes('aria-label')).toBe('Play')
    await button.trigger('click')
    expect(w.attributes('data-paused')).toBe('false')
  })

  it('pauses while the pointer is over it, unless pauseOnHover is off, and while focus is inside', async () => {
    const on = mountTicker()
    await nextTick()
    expect(on.get('[data-part="track"]').classes()).toContain('hover:[animation-play-state:paused]!')
    expect(on.get('[data-part="track"]').classes()).toContain('has-[:focus]:[animation-play-state:paused]!')
    const off = mountTicker({ pauseOnHover: false })
    await nextTick()
    expect(off.get('[data-part="track"]').classes()).not.toContain('hover:[animation-play-state:paused]!')
  })

  it('a hidden document pauses it and a shown one lets it run', async () => {
    const w = mountTicker()
    await nextTick()
    Object.defineProperty(document, 'hidden', { value: true, configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))
    await nextTick()
    expect(w.attributes('data-hidden')).toBe('true')
    Object.defineProperty(document, 'hidden', { value: false, configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))
    await nextTick()
    expect(w.attributes('data-hidden')).toBe('false')
  })

  it('with autoplay off there is no loop, no second copy and no button; the strip scrolls by hand', async () => {
    const w = mountTicker({ autoplay: false })
    await nextTick()
    expect(w.findAll('[data-part="copy"]')).toHaveLength(1)
    expect(w.find('[data-part="pause-button"]').exists()).toBe(false)
    expect(w.attributes('data-loop')).toBe('false')
    expect(w.get('[data-part="viewport"]').attributes('tabindex')).toBe('0')
  })

  it('under reduced motion there is no loop, no second copy and no pause button, and the strip takes focus', async () => {
    reduced(true)
    const w = mountTicker()
    await nextTick()
    expect(w.findAll('[data-part="copy"]')).toHaveLength(1)
    expect(w.find('[data-part="pause-button"]').exists()).toBe(false)
    expect(w.attributes('data-loop')).toBe('false')
    expect(w.get('[data-part="viewport"]').attributes('tabindex')).toBe('0')
  })

  it('the server HTML holds the first copy only: no second copy, no loop, no pause button', async () => {
    const html = await renderToString(createSSRApp({ render: () => h(ITicker, { items }) }).use(IspaElement))
    expect(html.match(/data-part="copy"/g)).toHaveLength(1)
    expect(html).toContain('data-loop="false"')
    expect(html).not.toContain('pause-button')
    expect(html).toContain('Admissions open')
  })

  it('no items renders an empty line without a loop and without throwing', async () => {
    const w = mountTicker({ items: [] })
    await nextTick()
    expect(w.findAll('li')).toHaveLength(0)
    expect(w.find('[data-part="pause-button"]').exists()).toBe(false)
  })

  it('escapes the text of an item', () => {
    const w = mountTicker({ items: [{ label: '<img src=x onerror=alert(1)>', meta: '<b>1</b>' }], autoplay: false })
    expect(w.find('img, b').exists()).toBe(false)
    expect(w.get('li').text()).toContain('<img src=x onerror=alert(1)>')
  })

  it('matches its contract', () => {
    expectContract(ITicker, 'ticker')
  })

  it('loops once items arrive after mount, and stays reachable by hand until then', async () => {
    const w = mountTicker({ items: [] })
    expect(w.get('[data-part="viewport"]').attributes('tabindex')).toBe('0')
    await w.setProps({ items })
    expect(w.attributes('data-loop')).toBe('true')
    expect(w.findAll('[data-part="copy"]')).toHaveLength(2)
    expect(w.get('[data-part="viewport"]').attributes('tabindex')).toBeUndefined()
    expect(w.get('[data-part="viewport"]').classes()).toContain('motion-safe:group-data-[loop=true]:overflow-hidden')
  })

  it('writes no link for an address that runs code', () => {
    const w = mountTicker({ items: [{ label: 'Bad', href: ' javascript:alert(1)' }], autoplay: false })
    expect(w.find('a').exists()).toBe(false)
    expect(w.text()).toContain('Bad')
  })
})
