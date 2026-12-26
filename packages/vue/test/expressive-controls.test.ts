import { flushPromises, mount } from '@vue/test-utils'
import { h, ref } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import ICheckbox from '../src/components/i-checkbox.vue'
import IPagination from '../src/components/i-pagination.vue'
import ITabPanel from '../src/components/i-tab-panel.vue'
import ITabs from '../src/components/i-tabs.vue'
import { IButton, IspaElement } from '../src/index.ts'

const wrappers: Array<{ unmount(): void }> = []
const hosts: HTMLElement[] = []
/** A host element in the page, with the expressive switch on it or not. */
function host(on: boolean) {
  const el = document.createElement('div')
  if (on) el.setAttribute('data-motion', 'expressive')
  document.body.append(el)
  hosts.push(el)
  return el
}
afterEach(() => {
  while (wrappers.length) wrappers.pop()!.unmount()
  while (hosts.length) hosts.pop()!.remove()
})

// jsdom has no layout: tabs and items are placed 100px apart and are 80px wide.
beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, 'offsetLeft', 'get').mockImplementation(function (this: HTMLElement) {
    return Array.from(this.parentElement?.children ?? []).indexOf(this) * 100
  })
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(80)
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(32)
  vi.spyOn(HTMLElement.prototype, 'offsetTop', 'get').mockReturnValue(0)
})
afterEach(() => vi.restoreAllMocks())

const classes = (w: { classes(): string[] }) => w.classes()

describe('expressive controls', () => {
  it('button press scales only under the switch', () => {
    const w = mount(IButton, { props: { variant: 'primary' }, slots: { default: 'Save' } })
    expect(classes(w)).toContain('expressive:active:scale-[.97]')
    expect(classes(w).filter((c) => /^scale-/.test(c))).toEqual([])
    expect(classes(w)).toContain('depth:shadow-soft')
  })

  it('link and text buttons stay flat', () => {
    for (const variant of ['link', 'text']) {
      const w = mount(IButton, { props: { variant }, slots: { default: 'Go' } })
      expect(classes(w).filter((c) => c.startsWith('expressive:') || c.startsWith('depth:'))).toEqual([])
    }
  })

  it('disabled and loading buttons do not lift', () => {
    for (const props of [{ disabled: true }, { loading: true }]) {
      const w = mount(IButton, { props: { variant: 'primary', ...props }, slots: { default: 'Save' } })
      expect(classes(w).filter((c) => c.startsWith('expressive:') || c.startsWith('depth:'))).toEqual([])
    }
  })

  it('tabs indicator follows the active tab', async () => {
    const tab = ref('a')
    const w = mount(
      () =>
        h(ITabs, { modelValue: tab.value, 'onUpdate:modelValue': (v: string) => (tab.value = v), 'aria-label': 'Account' }, () => [
          h(ITabPanel, { key: 'a', tab: 'One' }, () => 'A'),
          h(ITabPanel, { key: 'b', tab: 'Two' }, () => 'B'),
          h(ITabPanel, { key: 'c', tab: 'Three' }, () => 'C'),
        ]),
      { attachTo: host(true) },
    )
    wrappers.push(w)
    await flushPromises()
    const indicator = () => w.find('[data-part="indicator"]')
    expect(indicator().attributes('style')).toContain('--x: 0px')
    await w.findAll('[role="tab"]')[2]!.trigger('click')
    await flushPromises()
    expect(indicator().attributes('style')).toContain('--x: 200px')
    // The line has the real width of the tab and is not scaled at rest: a 1px line stretched by a scale is drawn too short or too long at 125% or 150% display scale.
    expect(indicator().attributes('style')).toContain('--w: 80px')
    expect(indicator().attributes('style')).toContain('--sx: 1;')
    expect(indicator().classes()).toContain('w-(--w)')
  })

  it('tabs have no indicator without the switch', async () => {
    const w = mount(() => h(ITabs, { modelValue: 'a' }, () => [h(ITabPanel, { key: 'a', tab: 'One' }, () => 'A')]), { attachTo: host(false) })
    wrappers.push(w)
    await flushPromises()
    expect(w.find('[data-part="indicator"]').exists()).toBe(false)
    expect(w.find('[role="tab"]').classes()).toContain('aria-selected:after:bg-primary-mark')
  })

  it('pagination indicator absent without the switch', async () => {
    const w = mount(IPagination, { props: { total: 100, modelValue: 2 }, attachTo: host(false), global: { plugins: [IspaElement] } })
    wrappers.push(w)
    await flushPromises()
    expect(w.find('[data-part="indicator"]').exists()).toBe(false)
    expect(w.find('[aria-current="page"]').classes()).toContain('inset-ring-primary-mark')
  })

  it('pagination indicator sits on the current page under the switch', async () => {
    const w = mount(IPagination, { props: { total: 100, modelValue: 2 }, attachTo: host(true), global: { plugins: [IspaElement] } })
    wrappers.push(w)
    await flushPromises()
    const indicator = w.find('[data-part="indicator"]')
    expect(indicator.exists()).toBe(true)
    // The previous button is the first child of the list, the indicator is not counted by the layout: page 2 is the third item.
    expect(indicator.attributes('style')).toContain('--w: 80px')
    expect(w.find('[aria-current="page"]').classes()).toContain('inset-ring-transparent')
  })

  it('checkbox check mark has draw animation under the switch only', () => {
    const w = mount(ICheckbox, { props: { modelValue: true } })
    const path = w.find('[data-part="tick"] path')
    expect(path.classes()).toContain('expressive:animate-draw')
    expect(path.classes().filter((c) => c === 'animate-draw')).toEqual([])
  })
})
