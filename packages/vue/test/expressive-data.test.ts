import { mount } from '@vue/test-utils'
import { h, nextTick } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import ICard from '../src/components/i-card.vue'
import ICollapse from '../src/components/i-collapse.vue'
import ICollapsePanel from '../src/components/i-collapse-panel.vue'
import ICount from '../src/components/i-count.vue'
import IEmpty from '../src/components/i-empty.vue'
import IStatistic from '../src/components/i-statistic.vue'
import IStatTile from '../src/components/i-stat-tile.vue'
import ITable from '../src/components/i-table.vue'

const hosts: HTMLElement[] = []
const wrappers: Array<{ unmount(): void }> = []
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
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

// Frames and the viewport are driven by hand: a frame runs when `frame(ms)` is called, an element is seen when `see()` is.
let frames: Array<(t: number) => void> = []
let seen: Array<() => void> = []
function stubBrowser(reduce = false) {
  frames = []
  seen = []
  vi.stubGlobal('requestAnimationFrame', (cb: (t: number) => void) => frames.push(cb))
  vi.stubGlobal('cancelAnimationFrame', () => {})
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(private cb: (entries: Array<{ isIntersecting: boolean }>) => void) {
        seen.push(() => this.cb([{ isIntersecting: true }]))
      }
      observe() {}
      disconnect() {}
      unobserve() {}
    },
  )
  vi.stubGlobal('matchMedia', (q: string) => ({ matches: reduce && q.includes('reduce'), addEventListener() {}, removeEventListener() {} }))
}
const frame = (ms: number) => {
  const run = frames
  frames = []
  run.forEach((cb) => cb(ms))
}
const see = () => seen.forEach((s) => s())
function put<T>(w: T & { unmount(): void }): T {
  wrappers.push(w)
  return w
}
beforeEach(() => stubBrowser())

describe('expressive data display', () => {
  it('card lifts on hover and softens under the switches only', () => {
    const w = put(mount(ICard, { props: { title: 'T' } }))
    const classes = w.classes()
    expect(classes).toContain('expressive:hover:-translate-y-0.5')
    expect(classes).toContain('depth:shadow-soft')
    expect(classes).toContain('depth:rounded-(--radius-card-x)')
    expect(classes.filter((c) => /^(hover:-translate|shadow-soft|shadow-lift)/.test(c))).toEqual([])
  })

  it('count up ends on the exact value and screen readers get the final value', async () => {
    const w = put(mount(ICount, { props: { value: 1234.5, format: { maximumFractionDigits: 1 } }, attachTo: host(true) }))
    await nextTick()
    see()
    await nextTick()
    // Mid-count: the digits on screen are hidden from assistive technology, the final text is not.
    frame(0)
    frame(300)
    await nextTick()
    expect(w.find('[data-part="value"]').attributes('aria-hidden')).toBe('true')
    expect(w.find('[data-part="final-text"]').text()).toBe('1,234.5')
    // The last frame lands on the target, not a rounded neighbour.
    frame(10_000)
    await nextTick()
    expect(w.find('[data-part="value"]').text()).toBe('1,234.5')
    expect(w.find('[data-part="value"]').attributes('aria-hidden')).toBeUndefined()
    expect(w.find('[data-part="final-text"]').exists()).toBe(false)
  })

  it('count up runs once on first view and starts from zero', async () => {
    const w = put(mount(ICount, { props: { value: 80 }, attachTo: host(true) }))
    await nextTick()
    expect(w.find('[data-part="value"]').text()).toBe('0')
    see()
    frame(0)
    frame(100)
    await nextTick()
    const mid = Number(w.find('[data-part="value"]').text())
    expect(mid).toBeGreaterThan(0)
    expect(mid).toBeLessThan(80)
    frame(10_000)
    await nextTick()
    expect(w.find('[data-part="value"]').text()).toBe('80')
    // A second sighting does not count again.
    see()
    frame(0)
    expect(w.find('[data-part="value"]').text()).toBe('80')
  })

  it('count up does not run under reduced motion', async () => {
    stubBrowser(true)
    const w = put(mount(ICount, { props: { value: 80 }, attachTo: host(true) }))
    await nextTick()
    expect(w.find('[data-part="value"]').text()).toBe('80')
    expect(seen).toHaveLength(0)
  })

  it('count up does not run without the switch', async () => {
    const w = put(mount(ICount, { props: { value: 80 }, attachTo: host(false) }))
    await nextTick()
    expect(w.find('[data-part="value"]').text()).toBe('80')
    expect(seen).toHaveLength(0)
  })

  it('statistic and stat tile count up on first view under the switch', async () => {
    const s = put(mount(IStatistic, { props: { title: 'Users', value: 40 }, attachTo: host(true) }))
    const t = put(mount(IStatTile, { props: { label: 'Open', value: 40 }, attachTo: host(true) }))
    await nextTick()
    // The figure on screen is at zero; the final value sits beside it for screen readers.
    expect(s.findAll('[data-part="value"]')[1]!.text()).toBe('0')
    expect(s.find('[data-part="final-text"]').text()).toBe('40')
    expect(t.find('[data-testid="stat-tile-value"]').text()).toBe('040')
    expect(t.find('[data-testid="stat-tile-value-final"]').text()).toBe('40')
    see()
    frame(0)
    frame(10_000)
    await nextTick()
    expect(s.findAll('[data-part="value"]')[1]!.text()).toBe('40')
    expect(t.find('[data-testid="stat-tile-value"]').text()).toBe('40')
    expect(t.find('[data-testid="stat-tile-value-final"]').exists()).toBe(false)
  })

  it('collapse content fades in and the chevron turns under the switch', () => {
    const w = put(
      mount(ICollapse, {
        props: { modelValue: ['a'] },
        slots: { default: () => [h(ICollapsePanel, { key: 'a', header: 'A' })] },
      }),
    )
    expect(w.find('[data-part="content-wrap"]').classes()).toContain('expressive:animate-fade-in')
    expect(w.find('[data-part="arrow"]').classes()).toContain('expressive:ease-spring')
  })

  it('empty pops in under the switch', () => {
    const w = put(mount(IEmpty))
    expect(w.classes()).toContain('expressive:animate-pop-in')
  })

  describe('table', () => {
    const columns: Array<Record<string, unknown>> = [
      { title: 'Name', dataIndex: 'name', key: 'name' },
      { title: 'Qty', dataIndex: 'qty', key: 'qty', sorter: (a: { qty: number }, b: { qty: number }) => a.qty - b.qty, defaultSortOrder: 'ascend' },
    ]
    const data = Array.from({ length: 25 }, (_, i) => ({ key: i, name: `Item ${i}`, qty: i }))
    const table = (props: Record<string, unknown>, on = true) => put(mount(ITable, { props: { columns: columns as never, dataSource: data, ...props }, attachTo: host(on) }))

    it('no blur inside table body', () => {
      const w = table({ rowSelection: { selectedRowKeys: [1] } })
      expect(w.find('[data-part="tbody"]').html()).not.toMatch(/backdrop-blur/)
      expect(w.html()).not.toMatch(/backdrop-blur/)
    })

    it('loading table shows skeleton rows under the switch, spinner without', async () => {
      const on = table({ loading: true, pagination: { pageSize: 4 } })
      await nextTick()
      expect(on.findAll('[data-part="skeleton-row"]')).toHaveLength(4)
      expect(on.find('[data-part="row"]').exists()).toBe(false)
      expect(on.find('[data-part="overlay"]').exists()).toBe(false)
      expect(on.find('[aria-busy="true"]').exists()).toBe(true)
      const off = table({ loading: true, pagination: { pageSize: 4 } }, false)
      await nextTick()
      expect(off.findAll('[data-part="skeleton-row"]')).toHaveLength(0)
      expect(off.find('[data-part="overlay"]').exists()).toBe(true)
      expect(off.findAll('[data-part="row"]').length).toBeGreaterThan(0)
    })

    it('skeleton rows are capped at ten', async () => {
      const w = table({ loading: true, pagination: { pageSize: 50 } })
      await nextTick()
      expect(w.findAll('[data-part="skeleton-row"]')).toHaveLength(10)
    })

    it('an empty loading table shows no empty state behind the skeleton rows', async () => {
      const w = table({ loading: true, dataSource: [], pagination: { pageSize: 3 } })
      await nextTick()
      expect(w.findAll('[data-part="skeleton-row"]')).toHaveLength(3)
      expect(w.find('[data-part="empty-row"]').exists()).toBe(false)
    })

    it('a loaded table shows its rows under the switch', async () => {
      const w = table({ loading: false, pagination: { pageSize: 4 } })
      await nextTick()
      expect(w.findAll('[data-part="skeleton-row"]')).toHaveLength(0)
      expect(w.findAll('[data-part="row"]')).toHaveLength(4)
    })

    it('sort caret rotates under the switch', () => {
      const w = table({})
      const carets = w.findAll('[data-part="sorter"] svg')
      expect(carets[0]!.classes()).toContain('expressive:animate-caret-turn')
      expect(carets[1]!.classes()).not.toContain('expressive:animate-caret-turn')
      expect(w.find('[data-part="sorter"]').classes().filter((c) => /^(rotate|animate)-/.test(c))).toEqual([])
    })

    it('row tint fades under the switch only', () => {
      const w = table({ rowSelection: { selectedRowKeys: [1] } })
      const row = w.find('[data-part="row"]').classes().join(' ')
      expect(row).toContain('expressive:[&>td]:transition-colors')
      expect(row).toContain('expressive:[&>td]:duration-100')
      expect(row).not.toMatch(/(^| )\[&>td\]:transition/)
    })
  })
})
