import { afterEach, describe, expect, it } from 'vitest'
import { flush, mount } from './alpine.ts'

afterEach(() => {
  document.body.innerHTML = ''
  sessionStorage.clear()
})

// Four days of December 2026 are enough: the 30th and 31st, then the 1st of January and the 1st of December.
const dates = ['2026-12-01', '2026-12-02', '2026-12-30', '2026-12-31', '2027-01-01']
const cells = dates.map((d, i) => `<td data-date="${d}"><button type="button" data-part="date" data-date="${d}" tabindex="${i === 1 ? 0 : -1}" aria-pressed="false">${d.slice(8)}</button></td>`).join('')
const html = () => `
<div x-data="ispaCalendar()" data-month="2026-12" data-week-start="1" data-href="/cal?month=__MONTH__">
  <div data-part="nav"><a data-month="2026-11" href="/cal?month=2026-11">prev</a><a data-month="2027-01" href="/cal?month=2027-01">next</a></div>
  <table data-part="grid"><tbody><tr>${cells}</tr></tbody></table>
</div>`
const root = (host: HTMLElement) => host.firstElementChild as HTMLElement
const button = (host: HTMLElement, date: string) => host.querySelector<HTMLButtonElement>(`button[data-date="${date}"]`)!
const press = (el: Element, key: string) => el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))

describe('ispaCalendar', () => {
  it('selects a date: aria-pressed moves, the tab stop follows and calendar-select is raised', async () => {
    const host = await mount(html())
    const seen: unknown[] = []
    root(host).addEventListener('calendar-select', (e) => seen.push((e as CustomEvent).detail))
    button(host, '2026-12-30').click()
    expect(button(host, '2026-12-30').getAttribute('aria-pressed')).toBe('true')
    expect(host.querySelectorAll('[aria-pressed="true"]')).toHaveLength(1)
    expect(host.querySelectorAll('button[tabindex="0"]')).toHaveLength(1)
    expect(button(host, '2026-12-30').tabIndex).toBe(0)
    expect(seen).toEqual([{ date: '2026-12-30' }])
  })

  it('moves the focus with the arrow keys inside the month and keeps one tab stop', async () => {
    const host = await mount(html())
    button(host, '2026-12-30').focus()
    press(button(host, '2026-12-30'), 'ArrowRight')
    expect(document.activeElement).toBe(button(host, '2026-12-31'))
    expect(host.querySelectorAll('button[tabindex="0"]')).toHaveLength(1)
    expect(button(host, '2026-12-31').tabIndex).toBe(0)
    press(button(host, '2026-12-31'), 'ArrowLeft')
    expect(document.activeElement).toBe(button(host, '2026-12-30'))
    press(button(host, '2026-12-30'), 'Home')
    // 2026-12-28 is the Monday of that week and is not in this short grid: nothing moves.
    expect(document.activeElement).toBe(button(host, '2026-12-30'))
  })

  it('asks for another month when the focus leaves the shown one, and a page can handle it', async () => {
    const host = await mount(html())
    const seen: unknown[] = []
    root(host).addEventListener('calendar-month', (e) => {
      seen.push((e as CustomEvent).detail)
      e.preventDefault()
    })
    button(host, '2026-12-31').focus()
    press(button(host, '2026-12-31'), 'ArrowRight')
    press(button(host, '2026-12-01'), 'PageUp')
    expect(seen).toEqual([
      { month: '2027-01', date: '2027-01-01' },
      { month: '2026-11', date: '2026-11-01' },
    ])
    // The page handled it: nothing was stored to restore.
    expect(sessionStorage.getItem('ispaCalendarFocus')).toBeNull()
  })

  it('raises calendar-month for a month link and lets a page cancel the navigation', async () => {
    const host = await mount(html())
    const seen: unknown[] = []
    root(host).addEventListener('calendar-month', (e) => {
      seen.push((e as CustomEvent).detail)
      e.preventDefault()
    })
    const next = host.querySelector<HTMLAnchorElement>('a[data-month="2027-01"]')!
    const click = new MouseEvent('click', { bubbles: true, cancelable: true })
    next.dispatchEvent(click)
    expect(seen).toEqual([{ month: '2027-01', date: '' }])
    expect(click.defaultPrevented).toBe(true)
  })

  it('leaves a month link alone when nobody cancels it', async () => {
    const host = await mount(html())
    let prevented: boolean | null = null
    // Runs after the component's handler; it also stops jsdom from trying to navigate.
    document.addEventListener('click', (e) => { prevented = e.defaultPrevented; e.preventDefault() }, { once: true })
    host.querySelector<HTMLElement>('a[data-month="2026-11"]')!.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
    expect(prevented).toBe(false)
  })

  it('puts the focus back on the date after the month was loaded by the keyboard', async () => {
    sessionStorage.setItem('ispaCalendarFocus', '2026-12-31')
    const host = await mount(html())
    await flush()
    expect(document.activeElement).toBe(button(host, '2026-12-31'))
    expect(button(host, '2026-12-31').tabIndex).toBe(0)
    expect(sessionStorage.getItem('ispaCalendarFocus')).toBeNull()
  })
})
