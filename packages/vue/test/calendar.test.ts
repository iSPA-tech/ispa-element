import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import { ICalendar, IspaElement } from '../src/index.ts'
import { expectContract } from './contract.ts'

afterEach(() => {
  document.body.innerHTML = ''
})

const events = [
  { title: 'Christmas Mass', start: '2026-12-24T23:30', href: '/mass' },
  { title: 'Retreat', start: '2026-12-28', end: '2026-12-30', color: '#81300e' },
  { title: 'Council', start: '2026-12-28' },
  { title: 'Choir', start: '2026-12-28T19:00', color: 'red' },
  { title: 'Rosary', start: '2026-12-28T06:00' },
  { title: 'Vigil', start: '2026-12-28T21:00' },
  { title: 'Muted day', start: '2026-11-30T10:00' },
]
const mountIt = (props: Record<string, unknown> = {}, options: Record<string, unknown> = {}) =>
  mount(ICalendar, { props: { month: '2026-12', today: '2026-12-18', events, ...props }, attachTo: document.body, global: { plugins: [IspaElement] }, ...options })
const cell = (date: string) => document.querySelector<HTMLElement>(`td[data-date="${date}"]`)!
const dateButton = (date: string) => cell(date).querySelector<HTMLButtonElement>('button[data-part="date"]')!
const titles = (date: string) => [...cell(date).querySelectorAll('[data-part="event"]')].map((el) => el.querySelector('[data-part="event-title"]')!.textContent)

describe('ICalendar', () => {
  it('shows the month and year, weekday headers from Monday and a six-row grid', () => {
    mountIt()
    expect(document.querySelector('[data-part="title"]')!.textContent).toBe('December 2026')
    expect(document.querySelector('caption')!.textContent).toBe('December 2026')
    const heads = [...document.querySelectorAll('th[scope="col"]')]
    expect(heads.map((h) => h.textContent)).toEqual(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'])
    expect(heads[0]!.querySelector('abbr')!.getAttribute('title')).toBe('Monday')
    expect(document.querySelectorAll('tbody tr')).toHaveLength(6)
    expect(document.querySelectorAll('tbody td')).toHaveLength(42)
    expect(cell('2026-11-30')).not.toBeNull()
    expect(cell('2027-01-10')).not.toBeNull()
  })

  it('keeps six rows for a month that needs four and starts on the chosen weekday', () => {
    mountIt({ month: '2021-02', weekStart: 0, events: [] })
    expect(document.querySelectorAll('tbody tr')).toHaveLength(6)
    expect(document.querySelector('th[scope="col"]')!.textContent).toBe('Sun')
    expect(document.querySelector('tbody td')!.getAttribute('data-date')).toBe('2021-01-31')
  })

  it('marks today with aria-current and mutes the days outside the month', () => {
    mountIt()
    expect(document.querySelectorAll('[aria-current="date"]')).toHaveLength(1)
    expect(cell('2026-12-18').querySelector('[aria-current="date"]')).not.toBeNull()
    expect(cell('2026-11-30').dataset.outside).toBe('true')
    expect(cell('2026-12-01').dataset.outside).toBeUndefined()
  })

  it('lists the events of a day all-day first, then by time, then by title, and also on muted days', () => {
    mountIt({ maxEvents: 9 })
    expect(titles('2026-12-28')).toEqual(['Council', 'Retreat', 'Rosary', 'Choir', 'Vigil'])
    expect(titles('2026-11-30')).toEqual(['Muted day'])
  })

  it('shows a multi-day event on every day it covers', () => {
    mountIt()
    for (const date of ['2026-12-28', '2026-12-29', '2026-12-30']) expect(titles(date)).toContain('Retreat')
    expect(titles('2026-12-31')).toEqual([])
  })

  it('shows at most maxEvents titles and then "+N more"', () => {
    mountIt()
    expect(titles('2026-12-28')).toEqual(['Council', 'Retreat', 'Rosary'])
    expect(cell('2026-12-28').querySelector('[data-part="more"]')!.textContent).toBe('+2 more')
    expect(cell('2026-12-29').querySelector('[data-part="more"]')).toBeNull()
  })

  it('"+N more" is a button that shows every event of that day, until the month changes', async () => {
    const w = mountIt()
    const more = () => cell('2026-12-28').querySelector<HTMLButtonElement>('button[data-part="more"]')!
    expect(more().getAttribute('aria-expanded')).toBe('false')
    more().click()
    await nextTick()
    expect(more().getAttribute('aria-expanded')).toBe('true')
    expect(titles('2026-12-28')).toEqual(['Council', 'Retreat', 'Rosary', 'Choir', 'Vigil'])
    more().click()
    await nextTick()
    expect(titles('2026-12-28')).toHaveLength(3)
    more().click()
    await w.setProps({ month: '2027-01' })
    await w.setProps({ month: '2026-12' })
    expect(more().getAttribute('aria-expanded')).toBe('false')
  })

  it('an address that runs code is not a link', () => {
    mountIt({ events: [{ title: 'Bad', start: '2026-12-24', href: 'java\tscript:alert(1)' }] })
    expect(document.querySelectorAll('[data-part="event"]')).toHaveLength(2)
    expect(document.querySelectorAll('a[data-part="event"]')).toHaveLength(0)
  })

  it('shows the time of an event and takes the dot from a valid hex colour only', () => {
    mountIt({ maxEvents: 9 })
    const rows = [...cell('2026-12-28').querySelectorAll<HTMLElement>('[data-part="event"]')]
    expect(rows[2]!.querySelector('time')!.textContent).toBe('06:00')
    expect(rows[1]!.querySelector('time')).toBeNull()
    const dot = (row: HTMLElement) => row.querySelector<HTMLElement>('[data-part="dot"]')!
    expect(dot(rows[1]!).style.backgroundColor).not.toBe('')
    expect(dot(rows[1]!).className).not.toContain('bg-primary')
    expect(dot(rows[3]!).style.backgroundColor).toBe('')
    expect(dot(rows[3]!).className).toContain('bg-primary')
    expect(rows[3]!.querySelector('[data-part="event-title"]')!.className).toContain('text-ink')
  })

  it('makes a title a link with href, a button when the page listens, and plain text otherwise', async () => {
    const w = mountIt({ maxEvents: 9 })
    expect(cell('2026-12-24').querySelector('a[href="/mass"]')).not.toBeNull()
    expect(cell('2026-12-28').querySelector('button[data-part="event"]')).toBeNull()
    w.unmount()
    const clicks: unknown[] = []
    mountIt({ maxEvents: 9, onEventClick: (e: unknown) => clicks.push(e) })
    const button = cell('2026-12-28').querySelector<HTMLButtonElement>('button[data-part="event"]')!
    button.click()
    expect(clicks).toEqual([events[2]])
  })

  it('moves between months with previous, next and today and reports it', async () => {
    const w = mountIt()
    const buttons = () => [...document.querySelectorAll<HTMLButtonElement>('[data-part="nav"] button')]
    expect(buttons().map((b) => b.getAttribute('aria-label') ?? b.textContent)).toEqual(['Previous month', 'Today', 'Next month'])
    buttons()[2]!.click()
    await nextTick()
    expect(document.querySelector('[data-part="title"]')!.textContent).toBe('January 2027')
    buttons()[0]!.click()
    buttons()[0]!.click()
    await nextTick()
    expect(document.querySelector('[data-part="title"]')!.textContent).toBe('November 2026')
    buttons()[1]!.click()
    await nextTick()
    expect(document.querySelector('[data-part="title"]')!.textContent).toBe('December 2026')
    expect(w.emitted('update:month')!.map((e) => e[0])).toEqual(['2027-01', '2026-12', '2026-11', '2026-12'])
  })

  it('follows the month prop', async () => {
    const w = mountIt()
    await w.setProps({ month: '2027-03' })
    expect(document.querySelector('[data-part="title"]')!.textContent).toBe('March 2027')
  })

  it('lists the days of the month that have events in an agenda for small screens', () => {
    mountIt()
    const agenda = document.querySelector('[data-part="agenda"]')!
    expect(agenda.className).toContain('md:hidden')
    expect(agenda.querySelector('h3')!.textContent).toBe('Events this month')
    expect([...agenda.querySelectorAll('ol > li > time')].map((t) => t.getAttribute('datetime'))).toEqual(['2026-12-24', '2026-12-28', '2026-12-29', '2026-12-30'])
    mountIt({ events: [] })
    expect(document.querySelectorAll('[data-part="agenda"]')[1]!.textContent).toContain('No events this month')
  })

  it('has no date buttons and no grid role unless selectable', () => {
    mountIt()
    expect(document.querySelector('table')!.getAttribute('role')).toBeNull()
    expect(document.querySelectorAll('button[data-part="date"]')).toHaveLength(0)
  })

  it('selects a date by click and marks it with aria-pressed', async () => {
    const w = mountIt({ selectable: true })
    expect(document.querySelector('table')!.getAttribute('role')).toBe('grid')
    dateButton('2026-12-09').click()
    await nextTick()
    expect(dateButton('2026-12-09').getAttribute('aria-pressed')).toBe('true')
    expect(document.querySelectorAll('[aria-pressed="true"]')).toHaveLength(1)
    expect(w.emitted('update:selected')![0]).toEqual(['2026-12-09'])
    expect(w.emitted('select')![0]).toEqual(['2026-12-09'])
  })

  it('has one tab stop: the selected date, else today', async () => {
    const w = mountIt({ selectable: true })
    const stops = () => [...document.querySelectorAll('button[data-part="date"][tabindex="0"]')].map((b) => (b as HTMLElement).dataset.date)
    expect(stops()).toEqual(['2026-12-18'])
    await w.setProps({ selected: '2026-12-02' })
    expect(stops()).toEqual(['2026-12-02'])
  })

  it('drives the whole keyboard sequence and changes the month when the focus leaves it', async () => {
    const w = mountIt({ selectable: true })
    const press = async (key: string, extra: Record<string, unknown> = {}) => {
      await (document.activeElement as HTMLElement).dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...extra }))
      await nextTick()
      await nextTick()
    }
    const at = () => (document.activeElement as HTMLElement).dataset.date
    dateButton('2026-12-18').focus()
    await press('ArrowRight')
    expect(at()).toBe('2026-12-19')
    await press('ArrowDown')
    expect(at()).toBe('2026-12-26')
    await press('Home')
    expect(at()).toBe('2026-12-21')
    await press('End')
    expect(at()).toBe('2026-12-27')
    await press('ArrowUp')
    expect(at()).toBe('2026-12-20')
    await press('ArrowDown')
    await press('ArrowDown')
    await press('ArrowDown')
    expect(at()).toBe('2027-01-10')
    expect(document.querySelector('[data-part="title"]')!.textContent).toBe('January 2027')
    await press('PageUp')
    expect(at()).toBe('2026-12-10')
    expect(document.querySelector('[data-part="title"]')!.textContent).toBe('December 2026')
    await press('PageDown')
    expect(at()).toBe('2027-01-10')
    await press('ArrowLeft')
    expect(at()).toBe('2027-01-09')
    expect(w.emitted('update:month')!.map((e) => e[0])).toEqual(['2027-01', '2026-12', '2027-01'])
    // Only the focused date is a tab stop.
    expect(document.querySelectorAll('button[data-part="date"][tabindex="0"]')).toHaveLength(1)
  })

  it('keeps the focus on the date when the month changes under it', async () => {
    mountIt({ selectable: true })
    dateButton('2026-12-01').focus()
    await (document.activeElement as HTMLElement).dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true, cancelable: true }))
    await nextTick()
    await nextTick()
    expect((document.activeElement as HTMLElement).dataset.date).toBe('2026-11-30')
    expect(document.querySelector('[data-part="title"]')!.textContent).toBe('November 2026')
  })

  it('renders the day slot and the header-extra slot', () => {
    mountIt(
      {},
      {
        slots: {
          day: '<template #day="{ date, events, inMonth, isToday }"><b data-test="day">{{ date }}:{{ events.length }}:{{ inMonth }}:{{ isToday }}</b></template>',
          'header-extra': '<button type="button">New event</button>',
        },
      },
    )
    expect(cell('2026-12-18').querySelector('[data-test="day"]')!.textContent).toBe('2026-12-18:0:true:true')
    expect(cell('2026-11-30').querySelector('[data-test="day"]')!.textContent).toBe('2026-11-30:1:false:false')
    expect(document.querySelector('[data-part="header"]')!.textContent).toContain('New event')
  })

  it('uses the strings of the page', () => {
    mount(ICalendar, { props: { month: '2026-12', today: '2026-12-18', events: [] }, attachTo: document.body, global: { plugins: [[IspaElement, { t: (key: string, fallback: string) => (key === 'ispa.calendar.today' ? 'Hôm nay' : fallback) }]] } })
    expect(document.body.textContent).toContain('Hôm nay')
  })

  it('matches its contract', () => {
    expectContract(ICalendar, 'calendar')
  })
})
