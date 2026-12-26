import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mockRaf } from '../../core/test/raf.ts'
import { ICount, IspaElement } from '../src/index.ts'
import { expectContract } from './contract.ts'

const mockReduced = (matches: boolean) =>
  vi.stubGlobal('matchMedia', (q: string) => ({ matches: matches && q.includes('reduce'), media: q }))

// The duration token sits on the element itself: jsdom has no stylesheet to supply it.
function mountCount(props: Record<string, unknown>, locale = 'en-US') {
  return mount(ICount, {
    props,
    attrs: { style: '--transition-duration-base: 200ms; --transition-duration-slow: 400ms' },
    attachTo: document.body,
    global: { plugins: [[IspaElement, { locale: () => locale }]] },
  })
}

const visible = (w: ReturnType<typeof mountCount>) => w.get('[data-part="value"]')
const srText = (w: ReturnType<typeof mountCount>) => w.find('[data-part="final-text"]')

afterEach(() => {
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

describe('ICount', () => {
  it('formats with configured locale', () => {
    expect(mountCount({ value: 1234567 }, 'vi-VN').text()).toBe('1.234.567')
    expect(mountCount({ value: 1234567 }).text()).toBe('1,234,567')
    expect(mountCount({ value: 0.256, format: { style: 'percent', maximumFractionDigits: 1 } }).text()).toBe('25.6%')
  })

  it('renders placeholder for null', () => {
    expect(mountCount({ value: null }).text()).toBe('—')
    expect(mountCount({}).text()).toBe('—')
    expect(mountCount({ value: null, placeholder: 'n/a', mode: 'odometer' }).text()).toBe('n/a')
  })

  it('does not animate on first render', () => {
    mockReduced(false)
    const raf = mockRaf()
    const w = mountCount({ value: 500 })
    expect(raf.pending).toBe(0)
    expect(w.text()).toBe('500')
    expect(visible(w).attributes('aria-hidden')).toBeUndefined()
    expect(srText(w).exists()).toBe(false)
  })

  it('screen reader text is final value', async () => {
    mockReduced(false)
    const raf = mockRaf()
    const w = mountCount({ value: 100 })
    await w.setProps({ value: 2000 })
    raf.step(0)
    raf.step(100)
    await w.vm.$nextTick()
    // Mid-flight: the visible number is in between and hidden from assistive technology.
    const mid = Number(visible(w).text().replace(/,/g, ''))
    expect(mid).toBeGreaterThan(100)
    expect(mid).toBeLessThan(2000)
    expect(Number.isInteger(mid)).toBe(true)
    expect(visible(w).attributes('aria-hidden')).toBe('true')
    expect(srText(w).text()).toBe('2,000')
    expect(srText(w).classes()).toContain('sr-only')

    raf.step(100)
    await w.vm.$nextTick()
    expect(visible(w).text()).toBe('2,000')
    expect(visible(w).attributes('aria-hidden')).toBeUndefined()
    expect(srText(w).exists()).toBe(false)
    expect(w.text()).toBe('2,000')
  })

  it('retargets mid-animation', async () => {
    mockReduced(false)
    const raf = mockRaf()
    const w = mountCount({ value: 0 })
    await w.setProps({ value: 1000 })
    raf.step(0)
    raf.step(100)
    await w.setProps({ value: 300 })
    expect(srText(w).text()).toBe('300')
    raf.step(0)
    raf.step(200)
    await w.vm.$nextTick()
    expect(w.text()).toBe('300')
    expect(raf.pending).toBe(0)
  })

  it('a null value during an animation cancels it and shows the placeholder', async () => {
    mockReduced(false)
    const raf = mockRaf()
    const w = mountCount({ value: 0 })
    await w.setProps({ value: 1000 })
    raf.step(0)
    await w.setProps({ value: null })
    expect(raf.pending).toBe(0)
    expect(w.text()).toBe('—')
    // A number after null appears at once.
    await w.setProps({ value: 12 })
    expect(raf.pending).toBe(0)
    expect(w.text()).toBe('12')
  })

  it('reduced motion renders final value at once', async () => {
    mockReduced(true)
    const raf = mockRaf()
    const w = mountCount({ value: 100 })
    await w.setProps({ value: 2000 })
    expect(raf.pending).toBe(0)
    expect(w.text()).toBe('2,000')
    expect(visible(w).attributes('aria-hidden')).toBeUndefined()

    const odo = mountCount({ value: 100, mode: 'odometer' })
    expect(odo.get('[data-part="digit-column"] > span').classes()).toContain('motion-reduce:transition-none')
  })

  it('keeps the decimals of the values while counting', async () => {
    mockReduced(false)
    const raf = mockRaf()
    const w = mountCount({ value: 1.5, format: { minimumFractionDigits: 1, maximumFractionDigits: 1 } })
    await w.setProps({ value: 9.5 })
    raf.step(0)
    raf.step(100)
    await w.vm.$nextTick()
    expect(visible(w).text()).toMatch(/^\d\.\d$/)
  })

  it('reads the duration token named by the prop', async () => {
    mockReduced(false)
    const raf = mockRaf()
    const w = mountCount({ value: 0, duration: 'slow' })
    await w.setProps({ value: 100 })
    raf.step(0)
    raf.step(200)
    expect(raf.pending).toBe(1) // 400ms token: still running at 200ms
    raf.step(200)
    await w.vm.$nextTick()
    expect(w.text()).toBe('100')
  })

  it('odometer renders a column per digit and keeps separators', async () => {
    const w = mountCount({ value: 1234, mode: 'odometer' })
    const columns = w.findAll('[data-part="digit-column"]')
    expect(columns).toHaveLength(4)
    expect(columns.map((c) => c.get('span').attributes('style'))).toEqual(['--d: 1;', '--d: 2;', '--d: 3;', '--d: 4;'])
    expect(columns[0]!.get('span').findAll('span').map((s) => s.text()).join('')).toBe('0123456789')
    expect(visible(w).attributes('aria-hidden')).toBe('true')
    expect(visible(w).text()).toContain(',')
    expect(srText(w).text()).toBe('1,234')

    await w.setProps({ value: 1299 })
    expect(w.findAll('[data-part="digit-column"]').map((c) => c.get('span').attributes('style'))).toEqual([
      '--d: 1;', '--d: 2;', '--d: 9;', '--d: 9;',
    ])
    expect(srText(w).text()).toBe('1,299')
  })

  it('cancels the animation on unmount', async () => {
    mockReduced(false)
    const raf = mockRaf()
    const w = mountCount({ value: 0 })
    await w.setProps({ value: 1000 })
    raf.step(0)
    expect(raf.pending).toBe(1)
    w.unmount()
    expect(raf.pending).toBe(0)
  })

  it('count matches its contract', () => {
    expectContract(ICount, 'count')
  })

  it('shows the placeholder for a value that is no finite number', () => {
    for (const value of [Number.NaN, Number.POSITIVE_INFINITY]) expect(mountCount({ value }).text()).toBe('—')
  })
})

describe('ICount compact', () => {
  it('shortens from one million up and keeps the full number for screen readers and focus', () => {
    const w = mountCount({ value: 48500000, compact: true })
    expect(visible(w).text()).toBe('48.5M')
    expect(visible(w).attributes('aria-hidden')).toBe('true')
    expect(w.get('[data-part="final-text"]').text()).toBe('48,500,000')
    expect(w.get('[data-part="exact"]').text()).toBe('48,500,000')
    expect(w.attributes('tabindex')).toBe('0')
    expect(mountCount({ value: 1280, compact: true }).attributes('tabindex')).toBeUndefined()
  })
})
