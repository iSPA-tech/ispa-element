import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { IUsageMeter, IspaElement } from '../src/index.ts'
import { expectContract } from './contract.ts'

afterEach(() => {
  document.body.innerHTML = ''
})

const segments: Array<{ label: string; value: number; color?: 'info' }> = [
  { label: 'Photos', value: 20 },
  { label: 'Documents', value: 10, color: 'info' },
]
const mountIt = (props: Record<string, unknown> = {}) =>
  mount(IUsageMeter, { props: { segments, max: 100, label: 'Storage', unit: 'GB', locale: 'en', ...props }, attachTo: document.body, global: { plugins: [IspaElement] } })
const track = (w: ReturnType<typeof mountIt>) => w.get('[role="meter"]')
const widths = (w: ReturnType<typeof mountIt>) => w.findAll('[data-part="segment"]').map((s) => (s.element as HTMLElement).style.width)
const status = (w: ReturnType<typeof mountIt>) => w.attributes('data-state')

describe('IUsageMeter', () => {
  it('the track is a meter named by the title, with the value and its text', () => {
    const w = mountIt()
    const meter = track(w)
    expect(meter.attributes('aria-valuenow')).toBe('30')
    expect(meter.attributes('aria-valuemin')).toBe('0')
    expect(meter.attributes('aria-valuemax')).toBe('100')
    expect(meter.attributes('aria-valuetext')).toBe('30 GB of 100 GB used')
    const title = w.get('[data-part="label"]')
    expect(title.text()).toBe('Storage')
    expect(meter.attributes('aria-labelledby')).toBe(title.attributes('id'))
  })

  it('shows the used text on the right of the title row', () => {
    expect(mountIt().get('[data-part="used"]').text()).toBe('30 GB of 100 GB used')
    expect(mountIt({ unit: '' }).get('[data-part="used"]').text()).toBe('30 of 100 used')
  })

  it('without a label the used text names the meter', () => {
    const w = mountIt({ label: '' })
    expect(track(w).attributes('aria-labelledby')).toBe(w.get('[data-part="used"]').attributes('id'))
  })

  it('segments are as wide as their share of max', () => {
    expect(widths(mountIt())).toEqual(['20%', '10%'])
    expect(widths(mountIt({ max: 200 }))).toEqual(['10%', '5%'])
  })

  it('lists every segment in the legend with its value', () => {
    const w = mountIt()
    expect(w.findAll('[data-part="legend-label"]').map((i) => i.text())).toEqual(['Photos', 'Documents'])
    expect(w.findAll('[data-part="legend-value"]').map((i) => i.text())).toEqual(['20 GB', '10 GB'])
  })

  it('segments keep their colour near and over the limit', () => {
    const w = mountIt()
    const segs = w.findAll('[data-part="segment"]')
    expect(segs[0]!.classes()).toContain('bg-primary-mark')
    expect(segs[1]!.classes()).toContain('bg-info-mark')
    for (const value of [90, 100]) expect(mountIt({ segments: [{ label: 'A', value }] }).get('[data-part="segment"]').classes()).toContain('bg-primary-mark')
    expect(mountIt({ segments: [{ label: 'A', value: 100 }] }).get('[data-part="used"]').classes()).toContain('text-danger-ink')
  })

  it('stays normal below warnAt with no status line', () => {
    const w = mountIt()
    expect(status(w)).toBe('normal')
    expect(w.find('[data-part="status"]').exists()).toBe(false)
  })

  it('warns from warnAt, with words and an icon', () => {
    const w = mountIt({ segments: [{ label: 'A', value: 80 }] })
    expect(status(w)).toBe('warning')
    const line = w.get('[data-part="status"]')
    expect(line.text()).toBe('Almost at the limit')
    expect(line.find('svg').exists()).toBe(true)
    expect(track(w).attributes('aria-valuetext')).toBe('80 GB of 100 GB used. Almost at the limit')
  })

  it('warnAt moves the threshold', () => {
    expect(status(mountIt({ segments: [{ label: 'A', value: 50 }], warnAt: 0.5 }))).toBe('warning')
    expect(status(mountIt({ segments: [{ label: 'A', value: 90 }], warnAt: 0.95 }))).toBe('normal')
  })

  it('is danger at the limit', () => {
    const w = mountIt({ segments: [{ label: 'A', value: 100 }] })
    expect(status(w)).toBe('danger')
    expect(w.get('[data-part="status"]').text()).toBe('Limit reached')
  })

  it('segments adding up above max: the bar clamps at 100% and the status is danger', () => {
    const w = mountIt({ segments: [{ label: 'A', value: 90 }, { label: 'B', value: 60 }] })
    expect(status(w)).toBe('danger')
    const total = widths(w).reduce((sum, width) => sum + parseFloat(width), 0)
    expect(total).toBeCloseTo(100, 1)
    expect(track(w).attributes('aria-valuenow')).toBe('100')
  })

  it('max 0 does not divide by zero', () => {
    const empty = mountIt({ segments: [], max: 0 })
    expect(status(empty)).toBe('normal')
    expect(widths(empty)).toEqual([])
    const used = mountIt({ segments: [{ label: 'A', value: 5 }], max: 0 })
    expect(status(used)).toBe('danger')
    expect(widths(used)).toEqual(['100%'])
    expect(used.html()).not.toContain('NaN')
    expect(track(used).attributes('aria-valuenow')).toBe('0')
  })

  it('ignores values that are not numbers or are negative', () => {
    const w = mountIt({ segments: [{ label: 'A', value: Number.NaN }, { label: 'B', value: -5 }, { label: 'C', value: 'x' }, { label: 'D', value: 10 }, null, 3] })
    expect(w.html()).not.toContain('NaN')
    expect(track(w).attributes('aria-valuenow')).toBe('10')
  })

  it('no segments at all draws an empty track', () => {
    const w = mountIt({ segments: [] })
    expect(w.findAll('[data-part="segment"]')).toHaveLength(0)
    expect(w.find('[data-part="legend"]').exists()).toBe(false)
    expect(track(w).attributes('aria-valuenow')).toBe('0')
  })

  it('formats the numbers for the locale', () => {
    const w = mountIt({ segments: [{ label: 'A', value: 1234.5 }], max: 5000, unit: '', locale: 'vi' })
    expect(w.get('[data-part="used"]').text()).toBe('1.234,5 of 5.000 used')
  })

  it('segments grow only under the expressive layer', () => {
    const cls = mountIt().get('[data-part="segment"]').classes()
    expect(cls).toContain('expressive:animate-grow-x')
  })

  it('matches its contract', () => {
    expectContract(IUsageMeter, 'usage-meter')
  })
})
