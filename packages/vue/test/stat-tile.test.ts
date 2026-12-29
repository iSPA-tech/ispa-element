import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, ref } from 'vue'
import { mockRaf } from '../../core/test/raf.ts'
import { IspaElement, IStatStrip, IStatTile } from '../src/index.ts'
import { expectContract } from './contract.ts'

// Ported from base-admin/src/__tests__/components/i-stat-tile.spec.ts. Only the mounts differ:
// - the link stub is registered as the application's RouterLink, with the plugin option `router: true`;
// - the locale comes from the plugin option instead of the admin runtime;
// - the chart stub is registered as IChart, the way the plugin will register the real one.
const RouterLinkStub = defineComponent({
  name: 'RouterLink',
  props: ['to'],
  template: '<a data-test="rl" :data-to="JSON.stringify(to)"><slot /></a>',
})
const ChartStub = defineComponent({ name: 'IChart', props: ['type', 'series', 'firstSlot', 'options'], template: '<div />' })

const globalFor = (locale: string | (() => string) = 'en-US', extra: Record<string, unknown> = {}) => ({
  plugins: [[IspaElement, { router: true, locale: typeof locale === 'string' ? () => locale : locale }]] as never,
  components: { RouterLink: RouterLinkStub, ...extra },
  stubs: { IIcon: true },
})

const mountTile = (props: Record<string, unknown> = {}, locale: string | (() => string) = 'en-US') =>
  mount(IStatTile, { props: { label: 'Views', value: 1234, ...props }, global: globalFor(locale) })

const mockReduced = (matches: boolean) =>
  vi.stubGlobal('matchMedia', (q: string) => ({ matches: matches && q.includes('reduce'), media: q }))

afterEach(() => {
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

describe('i-stat-tile', () => {
  it('renders label and formatted value', () => {
    const w = mountTile()
    expect(w.text()).toContain('Views')
    expect(w.get('[data-testid="stat-tile-value"]').text()).toBe('1,234')
  })

  it('colours the delta pill by sign', () => {
    expect(mountTile({ delta: 12.5 }).get('[data-testid="stat-tile-delta"]').classes()).toContain('bg-success-soft')
    const down = mountTile({ delta: -3 }).get('[data-testid="stat-tile-delta"]')
    expect(down.classes()).toContain('bg-danger-soft')
    expect(down.text()).toContain('-3%')
    expect(mountTile({ delta: null }).find('[data-testid="stat-tile-delta"]').exists()).toBe(false)
  })

  it('shows decimals when `fractionDigits` is set, and the delta still follows `previous`', () => {
    expect(mountTile({ value: 2.46 }).get('[data-testid="stat-tile-value"]').text()).toBe('2')
    const w = mountTile({ value: 2.46, previous: 2, fractionDigits: 1 })
    expect(w.get('[data-testid="stat-tile-value"]').text()).toBe('2.5')
    expect(w.get('[data-testid="stat-tile-delta"]').text()).toContain('23%')
  })

  it('renders a router-link when `to` is set', () => {
    const w = mountTile({ to: { name: 'post-post' } })
    expect(w.find('[data-test="rl"]').exists()).toBe(true)
    expect(w.get('[data-test="rl"]').attributes('data-to')).toContain('post-post')
    expect(mountTile().find('[data-test="rl"]').exists()).toBe(false)
  })

  it('shows a skeleton instead of the value while loading', () => {
    const w = mountTile({ loading: true })
    expect(w.find('[data-testid="stat-tile-skeleton"]').exists()).toBe(true)
    expect(w.find('[data-testid="stat-tile-value"]').exists()).toBe(false)
  })

  it('renders the description prop and slot', () => {
    expect(mountTile({ description: 'last 7 days' }).get('[data-testid="stat-tile-description"]').text()).toBe('last 7 days')
    const w = mount(IStatTile, {
      props: { label: 'L', value: 1 },
      slots: { description: '<em>slot text</em>' },
      global: { stubs: { IIcon: true } },
    })
    expect(w.get('[data-testid="stat-tile-description"] em').text()).toBe('slot text')
  })

  it('renders a native button and emits click when a click handler is attached', async () => {
    const onClick = vi.fn()
    const w = mountTile({ onClick })
    expect(w.element.tagName).toBe('BUTTON')
    expect(w.attributes('type')).toBe('button')
    await w.trigger('click')
    expect(onClick).toHaveBeenCalledOnce()
    expect(mountTile({ as: 'button' }).element.tagName).toBe('BUTTON')
    expect(mountTile().element.tagName).toBe('DIV')
  })

  it('derives the delta from `previous` with one decimal, and `delta` wins', () => {
    const w = mountTile({ value: 1234, previous: 1000 })
    const pill = w.get('[data-testid="stat-tile-delta"]')
    expect(pill.text()).toContain('+23.4%')
    expect(pill.classes()).toContain('delta-up')
    expect(mountTile({ value: 5, previous: 0 }).find('[data-testid="stat-tile-delta"]').exists()).toBe(false)
    expect(mountTile({ value: 120, previous: 100, delta: -2 }).get('[data-testid="stat-tile-delta"]').classes()).toContain('delta-down')
  })

  it('`reverse` flips the pill classes but not the arrow', () => {
    const up = mountTile({ delta: 10, reverse: true }).get('[data-testid="stat-tile-delta"]')
    expect(up.classes()).toContain('bg-danger-soft')
    expect(up.classes()).toContain('delta-down')
    const down = mountTile({ delta: -10, reverse: true }).get('[data-testid="stat-tile-delta"]')
    expect(down.classes()).toContain('bg-success-soft')
    const icon = mountTile({ delta: 10, reverse: true }).getComponent({ name: 'i-icon' })
    expect(icon.attributes('icon')).toBe('arrow-up')
  })

  it('formats currency and percent by admin locale', () => {
    const text = (props: Record<string, unknown>, locale: string) =>
      mountTile(props, locale).get('[data-testid="stat-tile-value"]').text()
    expect(text({ value: 1500000, format: 'currency' }, 'vi-VN')).toContain('₫')
    expect(text({ value: 1248 }, 'vi-VN')).toBe('1.248')
    expect(text({ value: 12.34, format: 'percent' }, 'vi-VN')).toBe('12,3%')
    expect(text({ value: 1500000, format: 'currency', currency: 'USD' }, 'en-US')).toContain('$')
    expect(text({ value: 1500000, format: 'currency' }, 'en-US')).toContain('₫')
    expect(text({ value: 1248 }, 'en-US')).toBe('1,248')
    expect(text({ value: 12.34, format: 'percent' }, 'en-US')).toBe('12.3%')
  })

  it('compacts values from one million up and keeps the full value in the title', () => {
    const w = mountTile({ value: 192900000, format: 'currency' })
    const value = w.get('[data-testid="stat-tile-value"]')
    expect(value.text()).toMatch(/192\.9M|192,9 Tr/)
    expect(value.attributes('title')).toMatch(/192,900,000|192\.900\.000/)
    const plain = mountTile({ value: 1234, format: 'currency', compact: false })
    expect(plain.get('[data-testid="stat-tile-value"]').attributes('title')).toBeUndefined()
  })

  it('stays neutral by default and marks only warning/danger with a dot', () => {
    expect(mountTile({ tone: 'success' }).find('[data-testid="stat-tile-dot"]').exists()).toBe(false)
    expect(mountTile({ tone: 'warning' }).find('[data-testid="stat-tile-dot"]').classes()).toContain('bg-warning-mark')
    expect(mountTile({ tone: 'danger' }).find('[data-testid="stat-tile-dot"]').classes()).toContain('bg-danger-mark')
    expect(mountTile({}).classes().join(' ')).not.toMatch(/border-l-/)
  })

  it('shows a muted unit, a suffix, a meter and a badge', () => {
    const w = mountTile({ value: 4, suffix: '/ 1.000', meter: 0.4, badge: 'Cần nạp', tone: 'warning' })
    expect(w.get('[data-testid="stat-tile-suffix"]').text()).toBe('/ 1.000')
    expect(w.get('[data-testid="stat-tile-meter"] span').attributes('style')).toContain('width: 0.4%')
    expect(w.get('[data-testid="stat-tile-badge"]').classes()).toContain('bg-warning-soft')
    const percent = mountTile({ value: 42, format: 'percent' }).get('[data-testid="stat-tile-value"]')
    expect(percent.findAll('span').map((x) => x.text())).toEqual(['42', '%'])
  })

  it('never shows the attention dot on a zero count', () => {
    expect(mountTile({ value: 0, tone: 'warning' }).find('[data-testid="stat-tile-dot"]').exists()).toBe(false)
    expect(mountTile({ value: 3, tone: 'warning' }).find('[data-testid="stat-tile-dot"]').exists()).toBe(true)
  })

  describe('spark and value tone (dashboard hub band spec)', () => {
    const mountWithChart = (props: Record<string, unknown>) =>
      mount(IStatTile, {
        props: { label: 'Views', value: 4, ...props },
        // No plugin here: it would register the real IChart over the stub.
        global: { components: { RouterLink: RouterLinkStub, IChart: ChartStub }, stubs: { IIcon: true, IChart: true } },
      })

    it('draws a spark when the series has values', () => {
      const spark = mountWithChart({ spark: [0, 2, 5], sparkSlot: 3 }).find('[data-testid="stat-tile-spark"]')
      expect(spark.exists()).toBe(true)
      expect(spark.attributes('type')).toBe('spark')
    })

    it('hands the colour slot to the chart, so the spark follows a theme switch', () => {
      const spark = mountWithChart({ spark: [0, 2, 5], sparkSlot: 3 }).find('[data-testid="stat-tile-spark"]')
      expect(spark.attributes('first-slot')).toBe('3')
      expect(spark.attributes('options')).toBeUndefined()
    })

    it('draws no spark for all-zero data', () => {
      for (const spark of [[0, 0, 0], [], null]) {
        expect(mountWithChart({ spark }).find('[data-testid="stat-tile-spark"]').exists()).toBe(false)
      }
    })

    it('colours the value by valueTone except zero', () => {
      const valueClass = (props: Record<string, unknown>) =>
        mountWithChart(props).find('[data-testid="stat-tile-value"] span').classes()
      expect(valueClass({ value: 4, valueTone: 'warning' })).toContain('text-warning-ink')
      expect(valueClass({ value: 4, valueTone: 'warning' })).not.toContain('text-ink')
      expect(valueClass({ value: 0, valueTone: 'warning' })).not.toContain('text-warning-ink')
      expect(valueClass({ value: 7 })).toContain('text-ink')
    })

    it('draws no spark and does not warn when the application has no IChart', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
      // No plugin here: the plugin registers IChart.
      const w = mount(IStatTile, { props: { label: 'Views', value: 4, spark: [0, 2, 5] }, global: { stubs: { IIcon: true } } })
      expect(w.find('[data-testid="stat-tile-spark"]').exists()).toBe(false)
      expect(warn).not.toHaveBeenCalled()
      warn.mockRestore()
    })
  })

  // New cases.
  describe('count-up', () => {
    // The duration token sits on the tile itself: jsdom has no stylesheet to supply it.
    const mountCounting = (props: Record<string, unknown>) =>
      mount(IStatTile, {
        props: { label: 'Views', ...props },
        attrs: { style: '--transition-duration-slow: 320ms' },
        attachTo: document.body,
        global: globalFor(),
      })
    const main = (w: ReturnType<typeof mountCounting>) => w.get('[data-testid="stat-tile-value"] span')

    it('no count-up on first render', () => {
      mockReduced(false)
      const raf = mockRaf()
      const w = mountCounting({ value: 1234 })
      expect(raf.pending).toBe(0)
      expect(w.get('[data-testid="stat-tile-value"]').text()).toBe('1,234')
      expect(main(w).attributes('aria-hidden')).toBeUndefined()
      expect(w.find('[data-testid="stat-tile-value-final"]').exists()).toBe(false)
    })

    it('count-up on value change', async () => {
      mockReduced(false)
      const raf = mockRaf()
      const w = mountCounting({ value: 1000 })
      await w.setProps({ value: 5000 })
      raf.step(0)
      raf.step(160)
      await w.vm.$nextTick()
      const mid = Number(main(w).text().replace(/,/g, ''))
      expect(mid).toBeGreaterThan(1000)
      expect(mid).toBeLessThan(5000)
      // Assistive technology gets the final value, not the one in between.
      expect(main(w).attributes('aria-hidden')).toBe('true')
      expect(w.get('[data-testid="stat-tile-value-final"]').text()).toBe('5,000')
      expect(w.get('[data-testid="stat-tile-value-final"]').classes()).toContain('sr-only')

      raf.step(160)
      await w.vm.$nextTick()
      expect(raf.pending).toBe(0)
      expect(w.get('[data-testid="stat-tile-value"]').text()).toBe('5,000')
      expect(main(w).attributes('aria-hidden')).toBeUndefined()
      expect(w.find('[data-testid="stat-tile-value-final"]').exists()).toBe(false)
    })

    it('keeps the unit and the title on the final value while counting', async () => {
      mockReduced(false)
      const raf = mockRaf()
      const w = mountCounting({ value: 900000, format: 'currency' })
      await w.setProps({ value: 192900000 })
      raf.step(0)
      raf.step(160)
      await w.vm.$nextTick()
      const value = w.get('[data-testid="stat-tile-value"]')
      expect(value.attributes('title')).toBe('₫192,900,000')
      expect(w.get('[data-testid="stat-tile-value-final"]').text()).toBe('₫192.9M')
      raf.step(160)
      await w.vm.$nextTick()
      // en-US writes the symbol in front of the figure.
      expect(value.findAll('span').slice(0, 2).map((x) => x.text())).toEqual(['₫', '192.9M'])
    })

    it('does not count under reduced motion, for text values or while loading', async () => {
      mockReduced(true)
      const raf = mockRaf()
      const reduced = mountCounting({ value: 1000 })
      await reduced.setProps({ value: 5000 })
      expect(raf.pending).toBe(0)
      expect(reduced.get('[data-testid="stat-tile-value"]').text()).toBe('5,000')

      mockReduced(false)
      const text = mountCounting({ value: 'n/a' })
      expect(text.get('[data-testid="stat-tile-value"]').text()).toBe('n/a')
      await text.setProps({ value: 12 })
      expect(raf.pending).toBe(0)
      expect(text.get('[data-testid="stat-tile-value"]').text()).toBe('12')

      const loading = mountCounting({ value: 10, loading: true })
      await loading.setProps({ value: 5000, loading: false })
      expect(raf.pending).toBe(0)
      expect(loading.get('[data-testid="stat-tile-value"]').text()).toBe('5,000')
    })
  })

  it('uses configured locale', async () => {
    expect(mountTile({ value: 1234 }, 'vi-VN').get('[data-testid="stat-tile-value"]').text()).toBe('1.234')
    expect(mountTile({ delta: 12.5 }, 'vi-VN').get('[data-testid="stat-tile-delta"]').text()).toContain('+12,5%')
    // The option is a function, so a locale switch in the application reaches the tile.
    const tag = ref('en-US')
    const w = mountTile({ value: 1234 }, () => tag.value)
    expect(w.get('[data-testid="stat-tile-value"]').text()).toBe('1,234')
    tag.value = 'vi-VN'
    await w.vm.$nextTick()
    expect(w.get('[data-testid="stat-tile-value"]').text()).toBe('1.234')
  })

  it('falls back to an anchor without a router', () => {
    const w = mount(IStatTile, { props: { label: 'Posts', value: 3, to: '/posts' }, global: { stubs: { IIcon: true } } })
    expect(w.element.tagName).toBe('A')
    expect(w.attributes('href')).toBe('/posts')
    const object = mount(IStatTile, { props: { label: 'Posts', value: 3, to: { name: 'posts' } } })
    expect(object.element.tagName).toBe('A')
    expect(object.attributes('href')).toBeUndefined()
  })

  it('keeps the skeleton still under reduced motion', () => {
    const block = mountTile({ loading: true }).get('[data-testid="stat-tile-skeleton"] div')
    expect(block.classes()).toEqual(expect.arrayContaining(['animate-pulse', 'motion-reduce:animate-none']))
  })

  it('keeps the admin class string', () => {
    expect(mountTile().attributes('class')).toBe(
      'i-stat-tile flex min-w-0 flex-col gap-1.5 bg-surface p-3.5 no-underline rounded-lg border border-border',
    )
    expect(mountTile({ as: 'button' }).attributes('class')).toBe(
      'i-stat-tile flex min-w-0 flex-col gap-1.5 bg-surface p-3.5 no-underline rounded-lg border border-border ' +
        'hover:bg-surface-hover transition-colors w-full text-left cursor-pointer',
    )
    expect(mountTile().attributes('data-tone')).toBe('default')
  })

  it('stat tile matches its contract', () => {
    expectContract(IStatTile, 'stat-tile')
  })
})

describe('i-stat-strip', () => {
  const mountStrip = (props: Record<string, unknown> = {}, tiles = 6) =>
    mount(IStatStrip, {
      props,
      slots: { default: () => Array.from({ length: tiles }, (_, i) => h(IStatTile, { label: `T${i}`, value: i + 1 })) },
      global: { stubs: { IIcon: true } },
    })

  it('renders its tiles borderless, with hairlines', () => {
    const w = mountStrip({}, 2)
    expect(w.attributes('data-testid')).toBe('stat-strip')
    const tiles = w.findAll('[data-testid="stat-tile"]')
    expect(tiles).toHaveLength(2)
    for (const tile of tiles) {
      expect(tile.classes()).toContain('rounded-none')
      expect(tile.classes()).toContain('shadow-[0_0_0_1px_var(--color-border)]')
      expect(tile.classes()).not.toContain('border')
    }
  })

  it('maps cols to the admin grid classes and falls back to 6', () => {
    const base = 'i-stat-strip grid overflow-hidden rounded-xl border border-border bg-surface '
    expect(mountStrip({ cols: 2 }).attributes('class')).toBe(base + 'grid-cols-2')
    expect(mountStrip({ cols: 3 }).attributes('class')).toBe(base + 'grid-cols-1 sm:grid-cols-3')
    const six =
      base +
      'grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 [&>:last-child:nth-child(odd)]:col-span-2 sm:[&>:last-child:nth-child(odd)]:col-span-1'
    expect(mountStrip().attributes('class')).toBe(six)
    expect(mountStrip({ cols: 9 }).attributes('class')).toBe(six)
    expect(mountStrip({ cols: 4 }).classes()).toEqual(expect.arrayContaining(['grid-cols-2', 'lg:grid-cols-4']))
    expect(mountStrip({ cols: 5 }).classes()).toEqual(expect.arrayContaining(['sm:grid-cols-3', 'xl:grid-cols-5']))
  })

  it('stat strip matches its contract', () => {
    expectContract(IStatStrip, 'stat-strip')
  })

  it('has no trend without a value, and a change that reads 0% is neutral', () => {
    expect(mountTile({ value: null, previous: 100 }).find('[data-testid="stat-tile-delta"]').exists()).toBe(false)
    const flat = mountTile({ delta: -0.04 }).get('[data-testid="stat-tile-delta"]')
    expect(flat.text()).toBe('0%')
    expect(flat.classes()).toContain('delta-flat')
    expect(mountTile({ value: '0.00', tone: 'danger' }).find('[data-testid="stat-tile-dot"]').exists()).toBe(false)
  })

  it('drops an address that would run code', () => {
    const w = mount(IStatTile, { props: { label: 'x', value: 1, to: 'javascript:alert(1)' }, global: { plugins: [IspaElement] } })
    expect(w.element.tagName).toBe('A')
    expect(w.attributes('href')).toBeUndefined()
  })
})

describe('i-stat-tile figures', () => {
  it('draws the currency symbol on the side the locale writes it', () => {
    const value = (locale: string, currency: string, amount = 1234) => mountTile({ value: amount, format: 'currency', currency }, locale).get('[data-testid="stat-tile-value"]').text()
    expect(value('en-US', 'USD')).toBe('$1,234')
    expect(value('en-US', 'USD', -1234)).toBe('-$1,234')
    expect(value('vi-VN', 'VND').replace(/\s/g, '')).toBe('1.234₫')
  })

  it('reads the full number out and shows it on focus, not only in the title', () => {
    const w = mountTile({ value: 192900000 })
    expect(w.get('[data-testid="stat-tile-value-full"]').text()).toBe('192,900,000')
    expect(w.get('[data-testid="stat-tile-value-exact"]').text()).toBe('192,900,000')
    expect(w.get('[data-testid="stat-tile-value"]').attributes('tabindex')).toBe('0')
    // A tile that is a button holds no second tab stop.
    expect(mountTile({ value: 192900000, as: 'button' }).get('[data-testid="stat-tile-value"]').attributes('tabindex')).toBeUndefined()
  })

  it('shows at rest that a button or link tile can be pressed', () => {
    expect(mountTile({ as: 'button' }).find('[data-testid="stat-tile-go"]').exists()).toBe(true)
    expect(mountTile({ to: '/x' }).find('[data-testid="stat-tile-go"]').exists()).toBe(true)
    expect(mountTile().find('[data-testid="stat-tile-go"]').exists()).toBe(false)
  })

  it('reserves a block for each part the props ask for while loading', () => {
    const parts = ['delta', 'spark', 'meter', 'badge']
    const found = (w: ReturnType<typeof mountTile>) => parts.filter((p) => w.find(`[data-testid="stat-tile-skeleton-${p}"]`).exists())
    expect(found(mountTile({ loading: true, previous: 1, spark: [], meter: 40, badge: 'New' }))).toEqual(parts)
    expect(found(mountTile({ loading: true }))).toEqual([])
  })

  it('reads error and processing as danger and info', () => {
    expect(mountTile({ tone: 'error' }).find('[data-testid="stat-tile-dot"]').classes()).toContain('bg-danger-mark')
    expect(mountTile({ tone: 'processing', badge: 'Sync' }).get('[data-testid="stat-tile-badge"]').classes()).toContain('bg-info-soft')
  })

  it('has as many columns as tiles when there are fewer tiles than asked', () => {
    const mountFew = (tiles: number) => mount(IStatStrip, { props: { cols: 6 }, slots: { default: () => Array.from({ length: tiles }, (_, i) => h(IStatTile, { label: `T${i}`, value: i })) }, global: { stubs: { IIcon: true } } })
    expect(mountFew(3).classes()).toContain('sm:grid-cols-3')
    expect(mountFew(4).classes()).toContain('lg:grid-cols-4')
  })
})
