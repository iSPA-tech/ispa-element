import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from './alpine.ts'

const NOW = Date.parse('2027-01-01T00:00:00Z')
const DAY = 86_400_000
beforeEach(() => {
  vi.setSystemTime(NOW)
})
afterEach(() => {
  vi.useRealTimers()
  document.body.innerHTML = ''
})

const units = ['days', 'hours']
const html = (to: number, list: string[] = units) => `
<div role="timer" aria-label="Countdown" data-state="running" x-data='ispaCountdown({ to: ${to}, units: ${JSON.stringify(list)}, locale: "en" })'
  data-labels='{"left":"{time} left"}' x-bind:data-state="ended ? 'ended' : 'running'">
  ${list.map((u) => `<div data-part="unit"><span data-part="value"><span x-show="parts === null">--</span><template x-for="v in [shown('${u}')]" :key="v"><span x-text="v"></span></template></span></div>`).join('')}
  <p x-show="ended" style="display: none" data-part="ended">Ended</p>
  <span data-part="summary" x-text="spoken"></span>
  <time datetime="2027-01-04T00:00:00.000Z">4 Jan</time>
</div>`

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

describe('ispaCountdown', () => {
  it('replaces the server dashes with the numbers and writes the words for screen readers', async () => {
    const host = await mount(html(NOW + 3 * DAY + 4 * 3_600_000))
    const values = () => [...host.querySelectorAll('[data-part="value"]')].map((v) => [...v.querySelectorAll('span')].filter((s) => s.style.display !== 'none').map((s) => s.textContent).join(''))
    expect(values()).toEqual(['03', '04'])
    expect(host.querySelector('[data-part="summary"]')!.textContent).toBe('3 days, 4 hours left')
    expect(host.querySelector('time')!.textContent).toMatch(/2027/)
    expect(host.firstElementChild!.getAttribute('data-state')).toBe('running')
  })

  it('shows the ended state at once for a past target, without a finish event', async () => {
    const finish = vi.fn()
    document.addEventListener('ispa-countdown-finish', finish)
    const host = await mount(html(NOW - 1000))
    const root = host.firstElementChild as HTMLElement
    expect(root.dataset.state).toBe('ended')
    expect((root.querySelector('[data-part="ended"]') as HTMLElement).style.display).not.toBe('none')
    expect(root.textContent).not.toMatch(/NaN|(?<!-)-\d/)
    expect(finish).not.toHaveBeenCalled()
    document.removeEventListener('ispa-countdown-finish', finish)
  })

  it('ends once, raising ispa-countdown-finish on the root', async () => {
    const finish = vi.fn()
    document.addEventListener('ispa-countdown-finish', finish)
    const host = await mount(html(NOW + 1_200, ['seconds']))
    const root = host.firstElementChild as HTMLElement
    expect(root.dataset.state).toBe('running')
    // The clock jumps past the target; the pending tick reads it.
    vi.setSystemTime(NOW + 3_000)
    await wait(1_400)
    expect(root.dataset.state).toBe('ended')
    expect(finish).toHaveBeenCalledTimes(1)
    document.removeEventListener('ispa-countdown-finish', finish)
  })

  it('treats an invalid target as ended', async () => {
    const host = await mount(html(Number.NaN))
    expect((host.firstElementChild as HTMLElement).dataset.state).toBe('ended')
  })
})
