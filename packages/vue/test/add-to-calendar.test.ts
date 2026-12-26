import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { IAddToCalendar, IspaElement } from '../src/index.ts'
import { expectContract } from './contract.ts'

afterEach(() => {
  vi.useRealTimers()
  document.body.innerHTML = ''
})

const base = { title: 'Christmas Mass', start: '2026-12-24T23:30:00+07:00' }
const mountIt = (props: Record<string, unknown> = {}) => mount(IAddToCalendar, { props: { ...base, ...props }, attachTo: document.body, global: { plugins: [IspaElement] } })

async function open(w: ReturnType<typeof mountIt>) {
  await w.get('button').trigger('click')
  await w.vm.$nextTick()
  await new Promise((resolve) => setTimeout(resolve, 20))
}
const items = () => [...document.querySelectorAll<HTMLAnchorElement>('[role="menuitem"]')]

describe('IAddToCalendar', () => {
  it('renders a button with the default name and opens a menu with three links', async () => {
    const w = mountIt()
    expect(w.get('button').text()).toBe('Add to calendar')
    expect(items()).toHaveLength(0)
    await open(w)
    expect(items().map((a) => a.textContent)).toEqual(['Google Calendar', 'Outlook.com', 'Apple Calendar or other app (.ics)'])
    expect(document.querySelector('[role="menu"]')!.getAttribute('aria-label')).toBe('Add to calendar')
  })

  it('opens Google and Outlook in a new tab and downloads the file', async () => {
    const w = mountIt({ filename: 'mass.ics' })
    await open(w)
    const [google, outlook, ics] = items() as [HTMLAnchorElement, HTMLAnchorElement, HTMLAnchorElement]
    expect(google.href).toContain('https://calendar.google.com/calendar/render?action=TEMPLATE&text=Christmas%20Mass&dates=20261224T163000Z/20261224T173000Z')
    expect(google.target).toBe('_blank')
    expect(google.rel).toBe('noopener')
    expect(outlook.href).toContain('startdt=2026-12-24T16%3A30%3A00Z')
    expect(outlook.target).toBe('_blank')
    expect(ics.href.startsWith('data:text/calendar;charset=utf-8,BEGIN%3AVCALENDAR%0D%0A')).toBe(true)
    expect(ics.getAttribute('download')).toBe('mass.ics')
    expect(ics.target).toBe('')
  })

  it('leaves the Outlook item out when the event repeats', async () => {
    const w = mountIt({ repeat: 'weekly', until: '2026-12-31' })
    await open(w)
    expect(items().map((a) => a.dataset.target)).toEqual(['google', 'ics'])
    expect(items()[0]!.href).toContain('recur=RRULE%3AFREQ%3DWEEKLY%3BUNTIL%3D20261231T165959Z')
  })

  it('uses the label prop and the strings of the page', async () => {
    const w = mount(IAddToCalendar, { props: { ...base }, attachTo: document.body, global: { plugins: [[IspaElement, { t: (key: string, fallback: string) => (key === 'ispa.add-to-calendar.label' ? 'Thêm vào lịch' : fallback) }]] } })
    expect(w.get('button').text()).toBe('Thêm vào lịch')
    const named = mountIt({ label: 'Save the date' })
    expect(named.get('button').text()).toBe('Save the date')
  })

  it('moves between the links with the arrow keys', async () => {
    const w = mountIt()
    await open(w)
    items()[0]!.focus()
    items()[0]!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
    expect(document.activeElement).toBe(items()[1])
    items()[1]!.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }))
    expect(document.activeElement).toBe(items()[2])
    items()[2]!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
    expect(document.activeElement).toBe(items()[0])
  })

  it('renders nothing without a title or with a start that is not a date', () => {
    expect(mountIt({ title: '' }).find('button').exists()).toBe(false)
    expect(mountIt({ start: 'tomorrow' }).find('button').exists()).toBe(false)
  })

  it('matches its contract', () => {
    expectContract(IAddToCalendar, 'add-to-calendar')
  })

  it('has a 36px trigger by default', () => {
    expect((IAddToCalendar as unknown as { props: { size: { default: string } } }).props.size.default).toBe('md')
  })
})
