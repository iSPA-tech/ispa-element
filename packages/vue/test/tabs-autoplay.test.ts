import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { h } from 'vue'
import { IspaElement } from '../src/index.ts'
import ITabPanel from '../src/components/i-tab-panel.vue'
import ITabs from '../src/components/i-tabs.vue'

const wrappers: Array<{ unmount(): void }> = []
function make(attrs = 'autoplay', setup: () => Record<string, unknown> = () => ({})) {
  const w = mount(
    {
      components: { ITabs, ITabPanel },
      setup,
      template: `<ITabs ${attrs} aria-label="Plans">
        <ITabPanel key="a" tab="One"><button type="button" id="inside">inside</button></ITabPanel>
        <ITabPanel key="b" tab="Two" disabled>Two body</ITabPanel>
        <ITabPanel key="c" tab="Three">Three body</ITabPanel>
      </ITabs>`,
    },
    { attachTo: document.body },
  )
  wrappers.push(w)
  return w
}
const chosen = (w: ReturnType<typeof make>) => w.findAll('[role="tab"]').findIndex((t) => t.attributes('aria-selected') === 'true')
const button = (w: ReturnType<typeof make>) => w.find('[data-part="autoplay"]')
const tick = async (ms: number) => {
  await vi.advanceTimersByTimeAsync(ms)
}

beforeEach(() => vi.useFakeTimers())
afterEach(() => {
  for (const w of wrappers.splice(0)) w.unmount()
  document.body.innerHTML = ''
  vi.useRealTimers()
  vi.unstubAllGlobals()
  Object.defineProperty(document, 'hidden', { configurable: true, value: false })
})

describe('tabs without autoplay', () => {
  it('has no button and no timer', () => {
    const w = make('')
    expect(button(w).exists()).toBe(false)
    expect(w.find('[data-part="timer"]').exists()).toBe(false)
  })
})

describe('tabs autoplay', () => {
  it('shows a pause button after the tab bar and a timer in the chosen tab', async () => {
    const w = make()
    await tick(0)
    const b = button(w)
    expect(b.exists()).toBe(true)
    expect(b.element.tagName).toBe('BUTTON')
    expect(b.attributes('type')).toBe('button')
    expect(b.attributes('aria-label')).toBe('Pause')
    expect(b.attributes('aria-pressed')).toBe('false')
    // The button is not a tab: it sits next to the tab bar, not in it.
    expect(w.get('[role="tablist"]').find('[data-part="autoplay"]').exists()).toBe(false)
    const timer = w.findAll('[data-part="timer"]')
    expect(timer).toHaveLength(1)
    expect(w.findAll('[role="tab"]')[0]!.find('[data-part="timer"]').exists()).toBe(true)
    expect(timer[0]!.attributes('aria-hidden')).toBe('true')
  })

  it('chooses the next enabled tab at each interval and wraps, emitting the change', async () => {
    const w = make('autoplay :interval="1000"')
    await tick(0)
    expect(chosen(w)).toBe(0)
    await tick(1000)
    expect(chosen(w)).toBe(2)
    await tick(1000)
    expect(chosen(w)).toBe(0)
  })

  it('uses 6000 ms by default', async () => {
    const w = make()
    await tick(5900)
    expect(chosen(w)).toBe(0)
    await tick(200)
    expect(chosen(w)).toBe(2)
  })

  it('emits update:modelValue and change when it moves on', async () => {
    const seen: string[] = []
    const w = make('autoplay :interval="1000" @change="log.push($event)"', () => ({ log: seen }))
    await tick(1000)
    expect(seen).toEqual(['c'])
    expect(w.findAll('[role="tab"]')[2]!.attributes('aria-selected')).toBe('true')
  })

  it('stops for good on a click on a tab', async () => {
    const w = make('autoplay :interval="1000"')
    await tick(500)
    await w.findAll('[role="tab"]')[2]!.trigger('click')
    expect(chosen(w)).toBe(2)
    await tick(10000)
    expect(chosen(w)).toBe(2)
    expect(button(w).attributes('aria-label')).toBe('Play')
    expect(button(w).attributes('aria-pressed')).toBe('true')
    expect(w.find('[data-part="timer"]').exists()).toBe(false)
    // Leaving a panel or the page changes nothing: it is over.
    document.dispatchEvent(new Event('visibilitychange'))
    await tick(5000)
    expect(chosen(w)).toBe(2)
  })

  it('stops for good on a key press on the tab bar', async () => {
    const w = make('autoplay :interval="1000"')
    await tick(0)
    await w.get('[role="tablist"]').trigger('keydown', { key: 'ArrowRight' })
    await tick(10000)
    expect(chosen(w)).toBe(0)
    expect(button(w).attributes('aria-label')).toBe('Play')
  })

  it('the button pauses and resumes, and starts again after a stop', async () => {
    const w = make('autoplay :interval="1000"')
    await tick(0)
    await button(w).trigger('click')
    expect(button(w).attributes('aria-label')).toBe('Play')
    expect(button(w).attributes('aria-pressed')).toBe('true')
    await tick(5000)
    expect(chosen(w)).toBe(0)
    await button(w).trigger('click')
    expect(button(w).attributes('aria-label')).toBe('Pause')
    expect(button(w).attributes('aria-pressed')).toBe('false')
    await tick(1000)
    expect(chosen(w)).toBe(2)
    // A click on a tab stops it for good, and the button brings it back.
    await w.findAll('[role="tab"]')[0]!.trigger('click')
    await tick(5000)
    expect(chosen(w)).toBe(0)
    await button(w).trigger('click')
    await tick(1000)
    expect(chosen(w)).toBe(2)
  })

  it('waits while the pointer is over the panel and counts a full interval again afterwards', async () => {
    const w = make('autoplay :interval="1000"')
    const panel = w.findAll('[role="tabpanel"]')[0]!
    await tick(900)
    await panel.trigger('pointerenter')
    await tick(5000)
    expect(chosen(w)).toBe(0)
    // The button still says the tabs run: the wait is not the person's choice.
    expect(button(w).attributes('aria-label')).toBe('Pause')
    await panel.trigger('pointerleave')
    await tick(900)
    expect(chosen(w)).toBe(0)
    await tick(200)
    expect(chosen(w)).toBe(2)
  })

  it('waits while the focus is inside the panel', async () => {
    const w = make('autoplay :interval="1000"')
    await tick(0)
    const panel = w.findAll('[role="tabpanel"]')[0]!
    await panel.get('#inside').trigger('focusin')
    await tick(5000)
    expect(chosen(w)).toBe(0)
    await panel.get('#inside').trigger('focusout', { relatedTarget: null })
    await tick(1000)
    expect(chosen(w)).toBe(2)
  })

  it('waits while the document is hidden', async () => {
    const w = make('autoplay :interval="1000"')
    Object.defineProperty(document, 'hidden', { configurable: true, value: true })
    document.dispatchEvent(new Event('visibilitychange'))
    await tick(5000)
    expect(chosen(w)).toBe(0)
    Object.defineProperty(document, 'hidden', { configurable: true, value: false })
    document.dispatchEvent(new Event('visibilitychange'))
    await tick(1000)
    expect(chosen(w)).toBe(2)
  })

  it('never starts under reduced motion and shows no button or timer', async () => {
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('reduce'), media: query }))
    const w = make('autoplay :interval="1000"')
    await tick(5000)
    expect(chosen(w)).toBe(0)
    expect(button(w).exists()).toBe(false)
    expect(w.find('[data-part="timer"]').exists()).toBe(false)
  })

  it('stops its timer when it is removed', async () => {
    const w = make('autoplay :interval="1000"')
    w.unmount()
    wrappers.pop()
    expect(vi.getTimerCount()).toBe(0)
  })
})

describe('ITabs in a narrow place', () => {
  it('brings a tab chosen from outside into view', async () => {
    const scrollTo = vi.fn()
    const w = mount(ITabs, { props: { modelValue: 'a' }, slots: { default: () => [h(ITabPanel, { key: 'a', tab: 'A' }), h(ITabPanel, { key: 'b', tab: 'B' })] }, attachTo: document.body, global: { plugins: [IspaElement] } })
    const list = w.get('[role="tablist"]').element as HTMLElement
    const tab = w.findAll('[role="tab"]')[1]!.element
    list.scrollTo = scrollTo
    Object.defineProperty(list, 'clientWidth', { value: 100 })
    Object.defineProperty(list, 'scrollWidth', { value: 300 })
    Object.defineProperty(tab, 'offsetLeft', { value: 200 })
    Object.defineProperty(tab, 'offsetWidth', { value: 60 })
    await w.setProps({ modelValue: 'b' })
    expect(scrollTo).toHaveBeenCalledWith({ left: 168, behavior: 'auto' })
    w.unmount()
  })
})
