import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { IRatingSummary, IspaElement } from '../src/index.ts'
import { expectContract } from './contract.ts'

const distribution = { 5: 70, 4: 20, 3: 6, 2: 3, 1: 1 }
const mountS = (props: Record<string, unknown> = {}) =>
  mount(IRatingSummary, { props: { average: 4.6, count: 100, distribution, ...props }, global: { plugins: [IspaElement] } })
const rows = (w: ReturnType<typeof mountS>) => w.findAll('[data-part="row"]')
const pct = (w: ReturnType<typeof mountS>) => w.findAll('[data-part="fill"]').map((el) => el.attributes('style') ?? '')

describe('IRatingSummary', () => {
  it('formats the average and the count with the locale', () => {
    const en = mountS({ average: 4.6, count: 1234 })
    expect(en.get('[data-part="average"]').text()).toBe('4.6')
    expect(en.get('[data-part="count"]').text()).toBe('1,234 reviews')
    const vi = mountS({ average: 4.6, count: 1234, locale: 'vi' })
    expect(vi.get('[data-part="average"]').text()).toBe('4,6')
    expect(vi.get('[data-part="count"]').text()).toContain('1.234')
  })

  it('draws five rows from 5 to 1 with pct custom properties', () => {
    const w = mountS()
    expect(rows(w)).toHaveLength(5)
    expect(rows(w).map((r) => r.get('[data-part="label"]').text())).toEqual(['5 stars', '4 stars', '3 stars', '2 stars', '1 star'])
    expect(pct(w)[0]).toContain('--pct: 0.7')
    expect(pct(w)[1]).toContain('--pct: 0.2')
    expect(rows(w)[0]!.get('[data-part="row-count"]').text()).toBe('70')
  })

  it('count 0 gives pct 0 and no NaN', () => {
    const w = mountS({ average: 0, count: 0, distribution: {} })
    expect(w.html()).not.toContain('NaN')
    expect(w.find('[data-part="average"]').exists()).toBe(false)
    expect(rows(w)).toHaveLength(0)
    expect(w.get('[data-part="empty"]').text()).toBe('No reviews yet')
  })

  it('a distribution above count clamps to 1', () => {
    const w = mountS({ count: 10, distribution: { 5: 50, 4: 0, 3: 0, 2: 0, 1: 0 } })
    expect(pct(w)[0]).toContain('--pct: 1')
  })

  it('filterable rows are buttons with aria-pressed and emit the star', async () => {
    const w = mountS({ filterable: true })
    const buttons = w.findAll('button[data-part="row"]')
    expect(buttons).toHaveLength(5)
    expect(buttons[0]!.attributes('aria-pressed')).toBe('false')
    await buttons[1]!.trigger('click')
    expect(w.emitted('update:modelValue')![0]).toEqual([4])
    expect(w.findAll('button[data-part="row"]')[1]!.attributes('aria-pressed')).toBe('true')
  })

  it('clicking the active row clears it', async () => {
    const w = mountS({ filterable: true, modelValue: 4 })
    expect(w.findAll('button[data-part="row"]')[1]!.attributes('aria-pressed')).toBe('true')
    await w.findAll('button[data-part="row"]')[1]!.trigger('click')
    expect(w.emitted('update:modelValue')![0]).toEqual([null])
    expect(w.findAll('button[data-part="row"]')[1]!.attributes('aria-pressed')).toBe('false')
  })

  it('rows that are not filterable are not buttons', () => {
    const w = mountS()
    expect(w.findAll('button')).toHaveLength(0)
  })

  it('shows read-only stars for the average', () => {
    const stars = mountS().get('[data-part="stars"] .i-rate')
    expect(stars.attributes('role')).toBe('img')
  })

  it('writes AggregateRating only with jsonLd, itemReviewed and a count above 0', () => {
    const ld = (w: ReturnType<typeof mountS>) => w.find('script[type="application/ld+json"]')
    expect(ld(mountS({ jsonLd: true }) ).exists()).toBe(false)
    expect(ld(mountS({ itemReviewed: { name: 'Acme' } })).exists()).toBe(false)
    expect(ld(mountS({ jsonLd: true, itemReviewed: { name: 'Acme' }, count: 0 })).exists()).toBe(false)
    const data = JSON.parse(ld(mountS({ jsonLd: true, itemReviewed: { name: 'Acme' } })).text())
    expect(data['@type']).toBe('Product')
    expect(data.name).toBe('Acme')
    expect(data.aggregateRating).toEqual({ '@type': 'AggregateRating', ratingValue: 4.6, reviewCount: 100, bestRating: 5, worstRating: 1 })
    expect(ld(mountS({ jsonLd: true, itemReviewed: { name: 'X</script>' } })).text()).not.toContain('</script>')
  })

  it('survives junk input', () => {
    const w = mountS({ average: Number.NaN, count: -3, distribution: { 5: 'x', 4: -2 } })
    expect(w.html()).not.toContain('NaN')
  })

  it('matches its contract', () => {
    expectContract(IRatingSummary, 'rating-summary')
  })

  it('reads numeric text as its number', () => {
    const w = mountS({ distribution: { 5: '70', 4: 'x' } })
    expect(rows(w).slice(0, 2).map((r) => r.get('[data-part="row-count"]').text())).toEqual(['70', '0'])
  })
})

describe('IRatingSummary rows and filter', () => {
  it('has one row for each star of max', () => {
    expect(rows(mountS({ max: 3 })).map((r) => r.get('[data-part="label"]').text())).toEqual(['3 stars', '2 stars', '1 star'])
  })

  it('marks the chosen filter row with a check', () => {
    const w = mountS({ filterable: true, modelValue: 4 })
    expect(w.findAll('[data-part="check"]')).toHaveLength(1)
    expect(rows(w)[1]!.find('[data-part="check"]').exists()).toBe(true)
    expect(rows(w)[1]!.classes()).toContain('aria-pressed:bg-primary-soft')
  })
})
