import { flushPromises, mount } from '@vue/test-utils'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { buildChartOptions, IChart, IspaElement, readPalette, type ChartPalette } from '../src/index.ts'
import { expectContract } from './contract.ts'

// apexcharts is mocked so jsdom draws nothing; every instance records what it was given.
const apex = vi.hoisted(() => ({ instances: [] as Array<Record<string, any>> }))
vi.mock('apexcharts', () => ({
  default: class FakeApexCharts {
    el: Element
    options: Record<string, any>
    render = vi.fn(async () => {})
    updateOptions = vi.fn()
    updateSeries = vi.fn()
    destroy = vi.fn()
    constructor(el: Element, options: Record<string, any>) {
      this.el = el
      this.options = options
      apex.instances.push(this)
    }
  },
}))

type Fixture = {
  samples: unknown[]
  colors: ChartPalette
  cases: Array<{ name: string; input: Record<string, unknown> & { locale: string }; output: unknown }>
}
const fixture = JSON.parse(
  readFileSync(path.resolve(import.meta.dirname, 'fixtures/chart-options.base-admin.json'), 'utf8'),
) as Fixture

// Same reduction the capture script used: a function becomes its results for the fixed samples.
const plain = (value: unknown): unknown => {
  if (typeof value === 'function') return { $fn: fixture.samples.map((s) => (value as (v: unknown) => unknown)(s) ?? null) }
  if (Array.isArray(value)) return value.map(plain)
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, plain(v)]))
  return value
}
// The admin passed its own locale code; the package takes a BCP 47 tag.
const tag = (adminLocale: string) => (adminLocale === 'vi' ? 'vi-VN' : 'en-US')

const colors: ChartPalette = {
  categorical: ['#1', '#2', '#3', '#4', '#5'],
  other: '#oo',
  status: { success: '#s', warning: '#w', danger: '#d', info: '#i' },
  surface: '#fff',
  grid: '#g',
  axis: '#a',
  ink: '#k',
}

describe('buildChartOptions', () => {
  it('builds trend options from defaults', () => {
    // Every case equals what base-admin's chart-options.js produced for the same input (captured once).
    expect(fixture.cases.length).toBeGreaterThanOrEqual(9)
    for (const c of fixture.cases) {
      const built = buildChartOptions({ ...c.input, colors: fixture.colors, locale: tag(c.input.locale) })
      expect(plain(built), c.name).toEqual(c.output)
    }
  })

  it('firstSlot rotates palette', () => {
    expect(buildChartOptions({ type: 'spark', colors, firstSlot: 3 }).colors).toEqual(['#3', '#4', '#5', '#1', '#2'])
    expect(buildChartOptions({ type: 'spark', colors }).colors).toEqual(colors.categorical)
    expect(buildChartOptions({ type: 'spark', colors, firstSlot: 99 }).colors).toEqual(['#5', '#1', '#2', '#3', '#4'])
  })

  // Ported from base-admin/src/__tests__/libs/chart-options.spec.ts.
  it('trend: smooth area, categorical colours in order, legend only from 2 series', () => {
    const o = buildChartOptions({ type: 'trend', colors, categories: ['a', 'b'], seriesCount: 1 })
    expect(o.chart.type).toBe('area')
    expect(o.chart.height).toBe(260)
    expect(o.colors).toEqual(colors.categorical)
    expect(o.stroke).toEqual({ curve: 'smooth', width: 2 })
    expect(o.fill.gradient.opacityFrom).toBe(0.25)
    expect(o.legend.show).toBe(false)
    expect(o.xaxis.categories).toEqual(['a', 'b'])
    expect(buildChartOptions({ type: 'trend', colors, seriesCount: 2 }).legend).toMatchObject({ show: true, position: 'top' })
    expect(Array.isArray(o.yaxis)).toBe(false)
  })

  it('status palette maps keys to status colours', () => {
    const o = buildChartOptions({ type: 'bars', colors, palette: 'status', statusKeys: ['danger', 'success'], seriesCount: 2 })
    expect(o.colors).toEqual(['#d', '#s'])
  })

  it('bars: rounded columns with a 2px surface gap', () => {
    const o = buildChartOptions({ type: 'bars', colors })
    expect(o.chart.type).toBe('bar')
    expect(o.plotOptions.bar).toMatchObject({ columnWidth: '70%', borderRadius: 2, borderRadiusApplication: 'end' })
    expect(o.stroke).toEqual({ width: 2, colors: ['#fff'] })
  })

  it('donut: no legend, surface gap, 70% hole, height 280', () => {
    const o = buildChartOptions({ type: 'donut', colors, seriesCount: 3 })
    expect(o.chart.type).toBe('donut')
    expect(o.chart.height).toBe(280)
    expect(o.legend.show).toBe(false)
    expect(o.stroke).toEqual({ width: 2, colors: ['#fff'] })
    expect(o.plotOptions.pie.donut.size).toBe('70%')
  })

  it('spark: sparkline area without tooltip or legend', () => {
    const o = buildChartOptions({ type: 'spark', colors, seriesCount: 3 })
    expect(o.chart.sparkline.enabled).toBe(true)
    expect(o.chart.height).toBe(32)
    expect(o.stroke.width).toBe(2)
    expect(o.tooltip.enabled).toBe(false)
    expect(o.legend.show).toBe(false)
  })

  it('honours height and formats numbers by locale', () => {
    const vi = buildChartOptions({ type: 'trend', colors, height: 300, locale: 'vi-VN' })
    expect(vi.chart.height).toBe(300)
    expect(vi.yaxis.labels.formatter(1248)).toBe('1.248')
    expect(buildChartOptions({ type: 'trend', colors, locale: 'en-US' }).yaxis.labels.formatter(1248)).toBe('1,248')
  })
})

const TOKENS: Record<string, string> = {
  '--color-chart-1': ' #111 ', '--color-chart-2': '#222', '--color-chart-3': '#333',
  '--color-chart-4': '#444', '--color-chart-5': '#555', '--color-chart-other': '#999',
  '--color-chart-grid': '#eee', '--color-chart-axis': '#777', '--color-surface': '#fff', '--color-ink': '#000',
  '--color-success': '#0a0', '--color-warning': '#fa0', '--color-danger': '#f00', '--color-info': '#00f',
}
const setTokens = (tokens: Record<string, string>) => {
  for (const [name, value] of Object.entries(tokens)) document.documentElement.style.setProperty(name, value)
}

describe('readPalette', () => {
  beforeEach(() => setTokens(TOKENS))
  afterEach(() => document.documentElement.removeAttribute('style'))

  it('reads and trims the custom properties from the document root', () => {
    const p = readPalette()
    expect(p.categorical).toEqual(['#111', '#222', '#333', '#444', '#555'])
    expect(p.other).toBe('#999')
    expect(p.status).toEqual({ success: '#0a0', warning: '#fa0', danger: '#f00', info: '#00f' })
    expect([p.surface, p.grid, p.axis, p.ink]).toEqual(['#fff', '#eee', '#777', '#000'])
  })

  it('reads from the element it is given', () => {
    const el = document.createElement('div')
    el.style.setProperty('--color-chart-grid', '#abc')
    document.body.append(el)
    expect(readPalette(el).grid).toBe('#abc')
    el.remove()
  })
})

describe('IChart', () => {
  const settle = async () => {
    await vi.dynamicImportSettled()
    await flushPromises()
  }
  const mountChart = async (props: Record<string, unknown> = {}, locale = 'en-US') => {
    const w = mount(IChart, {
      props: { series: [{ name: 'Views', data: [1, 2, 3] }], ...props },
      attachTo: document.body,
      global: { plugins: [[IspaElement, { locale: () => locale }]] },
    })
    await settle()
    return w
  }
  const last = () => apex.instances.at(-1)!

  beforeEach(() => {
    apex.instances.length = 0
    setTokens(TOKENS)
  })
  afterEach(() => {
    vi.unstubAllGlobals()
    document.documentElement.removeAttribute('style')
    document.documentElement.removeAttribute('class')
    document.documentElement.removeAttribute('data-theme')
    document.body.innerHTML = ''
  })

  it('draws once the palette is read, with the series and the token colours', async () => {
    const w = await mountChart({ categories: ['a', 'b', 'c'] })
    expect(apex.instances).toHaveLength(1)
    const chart = last()
    expect(chart.el).toBe(w.get('[data-part="plot"]').element)
    expect(chart.render).toHaveBeenCalledOnce()
    expect(chart.options.series).toEqual([{ name: 'Views', data: [1, 2, 3] }])
    expect(chart.options.colors).toEqual(['#111', '#222', '#333', '#444', '#555'])
    expect(chart.options.grid.borderColor).toBe('#eee')
    expect(chart.options.xaxis.categories).toEqual(['a', 'b', 'c'])
    expect(w.attributes('class')).toBe('i-chart min-w-0')
    expect(w.get('.relative').attributes('style')).toContain('min-height: 260px')
  })

  it('formats numbers with the configured locale', async () => {
    await mountChart({}, 'vi-VN')
    expect(last().options.yaxis.labels.formatter(1248)).toBe('1.248')
    await mountChart({}, 'en-US')
    expect(last().options.yaxis.labels.formatter(1248)).toBe('1,248')
  })

  it('re-reads palette on theme change', async () => {
    const disconnect = vi.spyOn(MutationObserver.prototype, 'disconnect')
    const w = await mountChart()
    const chart = last()
    // The application's dark theme: the class on <html> changes what the tokens resolve to.
    setTokens({ '--color-chart-grid': '#222831', '--color-chart-axis': '#9aa' })
    document.documentElement.classList.add('dark')
    await settle()
    expect(chart.updateOptions).toHaveBeenCalledOnce()
    const [next, redraw, animate] = chart.updateOptions.mock.calls[0]!
    expect(next.grid.borderColor).toBe('#222831')
    expect(next.xaxis.labels.style.colors).toBe('#9aa')
    expect(next.series).toEqual([{ name: 'Views', data: [1, 2, 3] }])
    expect([redraw, animate]).toEqual([false, true])
    // The same chart instance was recoloured, not rebuilt.
    expect(apex.instances).toHaveLength(1)

    // The tokens package also switches on [data-theme].
    setTokens({ '--color-chart-grid': '#eee' })
    document.documentElement.dataset.theme = 'light'
    await settle()
    expect(chart.updateOptions.mock.calls.at(-1)![0].grid.borderColor).toBe('#eee')

    // The observer is held by the component and released with it.
    w.unmount()
    expect(disconnect).toHaveBeenCalled()
    expect(chart.destroy).toHaveBeenCalledOnce()
    setTokens({ '--color-chart-grid': '#123' })
    document.documentElement.classList.remove('dark')
    await settle()
    expect(chart.updateOptions.mock.calls.at(-1)![0].grid.borderColor).toBe('#eee')
    disconnect.mockRestore()
  })

  it('merges `options` deeply over the built ones', async () => {
    await mountChart({ options: { chart: { stacked: true }, xaxis: { labels: { rotate: -45 } }, colors: ['#abc'] } })
    const o = last().options
    expect(o.chart).toMatchObject({ type: 'area', stacked: true, height: 260 })
    expect(o.xaxis.labels).toMatchObject({ rotate: -45, hideOverlappingLabels: true })
    expect(o.colors).toEqual(['#abc'])
  })

  it('uses firstSlot, the status palette, horizontal bars and a height override', async () => {
    await mountChart({ type: 'spark', firstSlot: 3 })
    expect(last().options.colors).toEqual(['#333', '#444', '#555', '#111', '#222'])
    await mountChart({ type: 'bars', palette: 'status', statusKeys: ['danger', 'success'], horizontal: true, height: 180 })
    const o = last().options
    expect(o.colors).toEqual(['#f00', '#0a0'])
    expect(o.plotOptions.bar.horizontal).toBe(true)
    expect(o.chart.height).toBe(180)
  })

  it('updates the series in place and rebuilds when the chart type changes', async () => {
    const w = await mountChart()
    const first = last()
    await w.setProps({ series: [{ name: 'Views', data: [4, 5, 6] }] })
    expect(first.updateSeries).toHaveBeenCalledWith([{ name: 'Views', data: [4, 5, 6] }], true)
    expect(apex.instances).toHaveLength(1)

    await w.setProps({ type: 'bars' })
    await settle()
    expect(first.destroy).toHaveBeenCalledOnce()
    expect(apex.instances).toHaveLength(2)
    expect(last().options.chart.type).toBe('bar')
  })

  it('creates no chart when it is unmounted before the library has loaded', async () => {
    const w = mount(IChart, { props: { series: [1, 2], type: 'donut' }, attachTo: document.body })
    w.unmount()
    await settle()
    expect(apex.instances).toHaveLength(0)
  })

  it('draws without animation under reduced motion', async () => {
    vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('reduce'), media: q }))
    await mountChart()
    expect(last().options.chart.animations.enabled).toBe(false)
    vi.stubGlobal('matchMedia', (q: string) => ({ matches: false, media: q }))
    await mountChart()
    expect(last().options.chart.animations).toEqual({ enabled: true, speed: 200 })
  })

  it('treats a spark as decorative and leaves other charts to the library accessibility', async () => {
    const spark = await mountChart({ type: 'spark' })
    expect(spark.attributes('aria-hidden')).toBe('true')
    expect(last().options.chart.accessibility).toEqual({ enabled: false })

    const trend = await mountChart({ options: { chart: { accessibility: { description: 'Views per day' } } } })
    expect(trend.attributes('aria-hidden')).toBeUndefined()
    expect(trend.attributes('role')).toBeUndefined()
    expect(last().options.chart.accessibility).toEqual({ description: 'Views per day' })
  })

  it('shows an empty state for series without points, and draws once points arrive', async () => {
    const w = await mountChart({ series: [{ name: 'Views', data: [] }] })
    expect(w.get('[data-part="empty"]').text()).toBe('No data')
    expect(apex.instances).toHaveLength(0)
    await w.setProps({ series: [{ name: 'Views', data: [1] }] })
    await settle()
    expect(apex.instances).toHaveLength(1)
    expect(w.find('[data-part="empty"]').exists()).toBe(false)
  })

  it('shows loading, then the page error with a retry that asks the page', async () => {
    const w = await mountChart({ loading: true })
    expect(w.find('[data-part="loading"]').exists()).toBe(true)
    await w.setProps({ loading: false, error: 'Server is down' })
    const error = w.get('[data-part="error"]')
    expect(error.text()).toContain('Server is down')
    await error.get('button').trigger('click')
    expect(w.emitted('retry')).toHaveLength(1)
  })

  it('says it could not load when drawing fails, and retry draws again', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const w = await mountChart()
    last().render.mockImplementation(async () => {})
    const broken = vi.spyOn(apex.instances, 'push').mockImplementationOnce(() => {
      throw new Error('boom')
    })
    await w.setProps({ type: 'bars' })
    await settle()
    broken.mockRestore()
    await w.get('[data-part="error"] button').trigger('click')
    await settle()
    expect(w.find('[data-part="error"]').exists()).toBe(false)
    expect(last().options.chart.type).toBe('bar')
  })

  it('takes the number of axis labels from the measured width', async () => {
    let measure = (_width: number) => {}
    vi.stubGlobal('ResizeObserver', class {
      constructor(callback: (entries: unknown[]) => void) {
        measure = (width) => callback([{ contentRect: { width } }])
      }
      observe() {}
      disconnect() {}
    })
    const categories = Array.from({ length: 14 }, (_, i) => `${i + 1}/11`)
    await mountChart({ categories })
    measure(280)
    await settle()
    expect(last().updateOptions.mock.calls.at(-1)![0].xaxis.tickAmount).toBe(5)
  })

  it('gives a donut a legend with the name and value of each slice', async () => {
    const w = await mountChart({ type: 'donut', series: [4820, 2310], options: { labels: ['Search', 'Direct'] } })
    expect(w.findAll('[data-part="legend"] li').map((li) => li.text().replace(/\s+/g, ''))).toEqual(['Search4,820', 'Direct2,310'])
  })

  it('chart matches its contract', () => {
    expectContract(IChart, 'chart')
  })
})
