import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { IBanner, IspaElement } from '../src/index.ts'

const wrappers: Array<{ unmount(): void }> = []
const MESSAGES = ['Free shipping this week', 'New range in store', 'Book a visit']

function reduced(on: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: on && query.includes('reduce'), media: query, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }))
}
function mountBanner(props: Record<string, unknown> = {}, plugin: Record<string, unknown> = {}) {
  const w = mount(IBanner, { props: { messages: MESSAGES, interval: 1000, ...props }, attachTo: document.body, global: { plugins: [[IspaElement, plugin]] } })
  wrappers.push(w)
  return w
}
const current = (w: ReturnType<typeof mountBanner>) => w.findAll('[data-part="messages"] p').findIndex((p) => p.attributes('data-current') === 'true')

beforeEach(() => {
  vi.useFakeTimers()
  reduced(false)
})
afterEach(() => {
  for (const w of wrappers.splice(0)) w.unmount()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

describe('IBanner rotating messages', () => {
  it('renders every message with the first current, and controls for two or more', async () => {
    const w = mountBanner()
    await nextTick()
    const items = w.findAll('[data-part="messages"] p')
    expect(items.map((p) => p.text())).toEqual(MESSAGES)
    expect(current(w)).toBe(0)
    expect(w.get('[data-part="previous"]').attributes('aria-label')).toBe('Previous message')
    expect(w.get('[data-part="next"]').attributes('aria-label')).toBe('Next message')
    expect(w.get('[data-part="toggle"]').attributes('aria-label')).toBe('Pause')
    // No live region speaks while it rotates by itself.
    expect(w.get('[data-part="live"]').text()).toBe('')
  })

  it('one message is plain text without controls; none leaves the slot', () => {
    const one = mountBanner({ messages: ['Only one'] })
    expect(one.find('[data-part="rotate"]').exists()).toBe(false)
    expect(one.text()).toContain('Only one')
    const none = mountBanner({ messages: [] }, {})
    expect(none.find('[data-part="messages"]').exists()).toBe(false)
  })

  it('rotates by itself and wraps', async () => {
    const w = mountBanner()
    await nextTick()
    await vi.advanceTimersByTimeAsync(1000)
    expect(current(w)).toBe(1)
    await vi.advanceTimersByTimeAsync(2000)
    expect(current(w)).toBe(0)
    expect(w.get('[data-part="live"]').text()).toBe('')
  })

  it('pauses on hover and on focus inside, and counts a full interval again afterwards', async () => {
    const w = mountBanner()
    await nextTick()
    await w.trigger('mouseenter')
    await vi.advanceTimersByTimeAsync(3000)
    expect(current(w)).toBe(0)
    await w.trigger('mouseleave')
    await vi.advanceTimersByTimeAsync(999)
    expect(current(w)).toBe(0)
    await vi.advanceTimersByTimeAsync(1)
    expect(current(w)).toBe(1)
    await w.get('[data-part="close"]').trigger('focusin')
    await vi.advanceTimersByTimeAsync(3000)
    expect(current(w)).toBe(1)
    await w.trigger('focusout', { relatedTarget: document.body })
    await vi.advanceTimersByTimeAsync(1000)
    expect(current(w)).toBe(2)
  })

  it('waits while the document is hidden', async () => {
    const w = mountBanner()
    await nextTick()
    Object.defineProperty(document, 'hidden', { value: true, configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))
    await vi.advanceTimersByTimeAsync(3000)
    expect(current(w)).toBe(0)
    Object.defineProperty(document, 'hidden', { value: false, configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))
    await vi.advanceTimersByTimeAsync(1000)
    expect(current(w)).toBe(1)
  })

  it('the pause button stops it until pressed again, and its name follows', async () => {
    const w = mountBanner()
    await nextTick()
    await w.get('[data-part="toggle"]').trigger('click')
    expect(w.get('[data-part="toggle"]').attributes('aria-label')).toBe('Play')
    await vi.advanceTimersByTimeAsync(3000)
    expect(current(w)).toBe(0)
    await w.get('[data-part="toggle"]').trigger('click')
    expect(w.get('[data-part="toggle"]').attributes('aria-label')).toBe('Pause')
    await vi.advanceTimersByTimeAsync(1000)
    expect(current(w)).toBe(1)
  })

  it('previous and next move, wrap, and announce the message once in a polite live text', async () => {
    const w = mountBanner()
    await nextTick()
    await w.get('[data-part="previous"]').trigger('click')
    expect(current(w)).toBe(2)
    expect(w.get('[data-part="live"]').text()).toBe('Book a visit')
    expect(w.get('[data-part="live"]').attributes('aria-live')).toBe('polite')
    await w.get('[data-part="next"]').trigger('click')
    expect(current(w)).toBe(0)
    expect(w.get('[data-part="live"]').text()).toBe('Free shipping this week')
  })

  it('under reduced motion nothing rotates and there is no pause button, but previous and next work', async () => {
    reduced(true)
    const w = mountBanner()
    await nextTick()
    expect(w.find('[data-part="toggle"]').exists()).toBe(false)
    await vi.advanceTimersByTimeAsync(5000)
    expect(current(w)).toBe(0)
    await w.get('[data-part="next"]').trigger('click')
    expect(current(w)).toBe(1)
  })

  it('only the current message is visible: the others are invisible, not just faded', async () => {
    const w = mountBanner()
    await nextTick()
    const items = w.findAll('[data-part="messages"] p')
    expect(items[1]!.classes()).toContain('data-[current=false]:invisible')
    expect(items[0]!.attributes('data-current')).toBe('true')
    expect(items[1]!.attributes('data-current')).toBe('false')
  })

  it('a closed banner stops rotating', async () => {
    const w = mountBanner()
    await nextTick()
    await w.get('[data-part="close"]').trigger('click')
    await vi.advanceTimersByTimeAsync(3000)
    expect(current(w)).toBe(0)
  })

  it('uses translated strings', async () => {
    const t = (key: string, fallback: string) => (key === 'ispa.banner.next' ? 'Tin sau' : fallback)
    const w = mountBanner({}, { t })
    await nextTick()
    expect(w.get('[data-part="next"]').attributes('aria-label')).toBe('Tin sau')
  })
})
