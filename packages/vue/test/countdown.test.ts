import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ICountdown, IspaElement } from '../src/index.ts'
import { expectContract } from './contract.ts'

const NOW = Date.parse('2027-01-01T00:00:00Z')
const DAY = 86_400_000
beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(NOW)
})
afterEach(() => vi.useRealTimers())

const mountSync = (props: Record<string, unknown> = {}) =>
  mount(ICountdown, { props: { to: NOW + 3 * DAY + 4 * 3_600_000 + 5 * 60_000 + 6_000, ...props }, global: { plugins: [IspaElement] } })
const mountIt = async (props: Record<string, unknown> = {}) => {
  const w = mountSync(props)
  await nextTick()
  return w
}
const values = (w: ReturnType<typeof mountSync>) => w.findAll('[data-part="value"]').map((v) => v.text())

describe('ICountdown', () => {
  it('is a named timer with one box per unit, hidden from assistive technology', async () => {
    const w = await mountIt()
    expect(w.attributes('role')).toBe('timer')
    expect(w.attributes('aria-label')).toBe('Countdown')
    expect(w.attributes('data-state')).toBe('running')
    expect(values(w)).toEqual(['03', '04', '05', '06'])
    expect(w.findAll('[data-part="unit-label"]').map((v) => v.text())).toEqual(['Days', 'Hours', 'Minutes', 'Seconds'])
    expect(w.get('[aria-hidden="true"]').findAll('[data-part="value"]')).toHaveLength(4)
    expect((await mountIt({ label: 'Sale ends' })).attributes('aria-label')).toBe('Sale ends')
  })

  it('starts with `--` in every box, so the boxes have their final size', async () => {
    const w = mountSync({ to: NOW + DAY })
    expect(values(w)).toEqual(['--', '--', '--', '--'])
    await nextTick()
    expect(values(w)[0]).toBe('01')
  })

  it('counts down from the clock every second', async () => {
    const w = await mountIt()
    await vi.advanceTimersByTimeAsync(1_000)
    expect(values(w)).toEqual(['03', '04', '05', '05'])
    await vi.advanceTimersByTimeAsync(6_000)
    expect(values(w)).toEqual(['03', '04', '04', '59'])
  })

  it('shows the right time after a long pause (computed from the clock)', async () => {
    const w = await mountIt()
    vi.setSystemTime(NOW + 2 * DAY)
    await vi.advanceTimersByTimeAsync(1_000)
    expect(values(w).slice(0, 2)).toEqual(['01', '04'])
  })

  it('lets the largest listed unit take the remainder', async () => {
    const w = await mountIt({ units: ['hours', 'minutes'] })
    expect(values(w)).toEqual(['76', '05'])
    expect(w.findAll('[data-part="unit"]')).toHaveLength(2)
  })

  it('shows the ended state at once for a past, now, invalid or empty target', async () => {
    for (const to of [NOW - DAY, NOW, 'soon', '', Number.NaN]) {
      const w = await mountIt({ to })
      expect(w.attributes('data-state')).toBe('ended')
      expect(w.get('[data-part="ended"]').text()).toBe('Ended')
      expect(w.text()).not.toMatch(/NaN|-\d/)
    }
  })

  it('fires finish once when the time runs out, not for a target that was already past', async () => {
    const w = await mountIt({ to: NOW + 2_000 })
    await vi.advanceTimersByTimeAsync(5_000)
    expect(w.emitted('finish')).toHaveLength(1)
    expect(w.attributes('data-state')).toBe('ended')
    expect((await mountIt({ to: NOW - 1 })).emitted('finish')).toBeUndefined()
  })

  it('writes the target as a <time> element, and can leave it out', async () => {
    const w = await mountIt({ to: '2027-03-01T00:00:00+07:00', showDate: true })
    expect(w.get('time').attributes('datetime')).toBe('2027-02-28T17:00:00.000Z')
    expect(w.get('time').text()).toMatch(/2027/)
    expect((await mountIt({ showDate: false })).find('time').exists()).toBe(false)
    expect((await mountIt({ to: 'soon' })).find('time').exists()).toBe(false)
  })

  it('says the time left in words for screen readers, updated once a minute, with no live region', async () => {
    const w = await mountIt()
    const summary = () => w.get('[data-part="summary"]').text()
    expect(summary()).toBe('3 days, 4 hours, 5 minutes left')
    await vi.advanceTimersByTimeAsync(5_000)
    expect(summary()).toBe('3 days, 4 hours, 5 minutes left')
    await vi.advanceTimersByTimeAsync(40_000)
    expect(summary()).toBe('3 days, 4 hours, 4 minutes left')
    expect(w.find('[aria-live]').exists()).toBe(false)
  })

  it('accepts epoch ms and a Date', async () => {
    expect(values(await mountIt({ to: NOW + 5_000, units: ['seconds'] }))).toEqual(['05'])
    expect(values(await mountIt({ to: new Date(NOW + 7_000), units: ['seconds'] }))).toEqual(['07'])
  })

  it('stops its timer when unmounted', async () => {
    const w = await mountIt()
    w.unmount()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('matches its contract', async () => {
    expectContract(ICountdown, 'countdown')
  })

  it('flip look draws two digits per unit and keeps the accessible text', async () => {
    const w = await mountIt({ look: 'flip' })
    expect(w.attributes('data-look')).toBe('flip')
    const cards = w.findAll('[data-part="value"]')
    expect(cards.map((c) => c.findAll('[data-part="digit"]').map((d) => d.text()).join(''))).toEqual(['03', '04', '05', '06'])
    expect(cards[0]!.classes()).toContain('tabular-nums')
    expect(w.get('[aria-hidden="true"]').findAll('[data-part="value"]')).toHaveLength(4)
    expect(w.get('[data-part="summary"]').text()).toBe('3 days, 4 hours, 5 minutes left')
    expect(w.findAll('[data-part="unit-label"]').map((v) => v.text())).toEqual(['Days', 'Hours', 'Minutes', 'Seconds'])
  })

  it('flip look turns only the digit that changed, and only under the expressive preset', async () => {
    const w = await mountIt({ look: 'flip' })
    const second = () => w.findAll('[data-part="value"]')[3]!.findAll('[data-part="digit"]')
    expect(second()[0]!.classes()).toContain('expressive:animate-flip')
    const tens = second()[0]!.element
    vi.advanceTimersByTime(1000)
    await nextTick()
    expect(second().map((d) => d.text())).toEqual(['0', '5'])
    // The tens digit kept its element, the ones digit is a new one.
    expect(second()[0]!.element).toBe(tens)
  })

  it('flip look starts with `--` and the same box in the ended state', async () => {
    const w = mountSync({ look: 'flip', to: NOW + DAY })
    expect(w.findAll('[data-part="value"]').map((v) => v.text())).toEqual(['--', '--', '--', '--'])
    const ended = await mountIt({ look: 'flip', to: NOW - 1000 })
    expect(ended.attributes('data-state')).toBe('ended')
    expect(ended.get('[data-part="ended"]').text()).toBe('Ended')
  })

  it('the default look has no digits', async () => {
    const w = await mountIt()
    expect(w.findAll('[data-part="digit"]')).toHaveLength(0)
    expect(w.attributes('data-look')).toBe('default')
  })
})

describe('ICountdown end', () => {
  it('announces the end once, and not for a date already past', async () => {
    const w = await mountIt({ to: NOW + 2000 })
    const said = () => w.get('[data-part="finished"]').text()
    expect(said()).toBe('')
    await vi.advanceTimersByTimeAsync(3000)
    expect(said()).toBe('Ended')
    expect((await mountIt({ to: NOW - 1000 })).get('[data-part="finished"]').text()).toBe('')
  })
})
