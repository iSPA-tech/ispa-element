import { flushPromises, mount } from '@vue/test-utils'
import dayjs from 'dayjs'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'
import { IDatePicker, IRangePicker, ITimePicker, ITimeRangePicker, IspaElement } from '../src/index.ts'
import { expectContract } from './contract.ts'
import { loadDayjs } from '../src/pickers/date-value.ts'

beforeAll(() => loadDayjs())
const wrappers: Array<{ unmount(): void }> = []
function mountWith(template: string, state: Record<string, unknown> = {}, plugin: Record<string, unknown> = {}) {
  const w = mount(
    { components: { IDatePicker, IRangePicker, ITimePicker, ITimeRangePicker }, setup: () => state, template },
    { attachTo: document.body, global: { plugins: [[IspaElement, plugin]] } },
  )
  wrappers.push(w)
  return w
}
type W = ReturnType<typeof mountWith>
const input = (w: W, i = 0) => w.findAll<HTMLInputElement>('input[role="combobox"]')[i]!
const panel = () => document.body.querySelector<HTMLElement>('[role="dialog"]')
const cell = (iso: string) => document.body.querySelector<HTMLElement>(`[role="gridcell"][data-date="${iso}"]`)
const open = async (w: W, i = 0) => {
  await input(w, i).trigger('click')
  await flushPromises()
}
const keyOn = async (el: Element | null, key: string, init: KeyboardEventInit = {}) => {
  el!.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }))
  await flushPromises()
}
const click = async (el: Element | null) => {
  el!.dispatchEvent(new MouseEvent('click', { bubbles: true }))
  await flushPromises()
}
const emitted = (w: W) => w.findComponent({ name: 'IDatePicker' }).emitted('update:modelValue') ?? []

afterEach(() => {
  for (const w of wrappers.splice(0)) w.unmount()
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

describe('pickers contract', () => {
  it.each([
    ['date-picker', IDatePicker],
    ['range-picker', IRangePicker],
    ['time-picker', ITimePicker],
    ['time-range-picker', ITimeRangePicker],
  ])('%s matches its contract', (id, component) => expectContract(component, id))
})

describe('IDatePicker', () => {
  it('round-trips dayjs and valueFormat', async () => {
    // A dayjs value comes back as dayjs, a string with valueFormat comes back as a string in that format.
    const day = ref<unknown>(dayjs('2026-12-14'))
    const text = ref<unknown>('14/12/2026')
    const w = mountWith(
      '<IDatePicker v-model="day" data-testid="a" /><IDatePicker v-model="text" value-format="DD/MM/YYYY" format="DD/MM/YYYY" data-testid="b" />',
      { day, text },
    )
    await flushPromises()
    expect(input(w, 0).element.value).toBe('2026-12-14')
    expect(input(w, 1).element.value).toBe('14/12/2026')
    await open(w, 0)
    await click(cell('2026-12-20'))
    expect(dayjs.isDayjs(day.value)).toBe(true)
    expect((day.value as dayjs.Dayjs).format('YYYY-MM-DD')).toBe('2026-12-20')
    expect(panel()).toBeNull() // choosing a day closes the panel
    await open(w, 1)
    await click(cell('2026-12-21'))
    expect(text.value).toBe('21/12/2026')
    expect(input(w, 1).element.value).toBe('21/12/2026')
  })

  it('emits a dayjs value from an empty model when no valueFormat is set, and a string with one', async () => {
    const empty = ref<unknown>(null)
    const w = mountWith('<IDatePicker v-model="empty" />', { empty })
    await flushPromises()
    await open(w)
    const today = document.body.querySelector<HTMLElement>('[role="gridcell"][aria-current="date"]')!
    await click(today)
    expect(dayjs.isDayjs(empty.value)).toBe(true)
    const withFormat = ref<unknown>(null)
    const w2 = mountWith('<IDatePicker v-model="v" value-format="YYYY-MM-DD" />', { v: withFormat })
    await open(w2)
    await click(document.body.querySelector('[role="gridcell"][aria-current="date"]'))
    expect(typeof withFormat.value).toBe('string')
  })

  it('arrow keys move by day, PageUp by month', async () => {
    const w = mountWith('<IDatePicker :model-value="v" />', { v: dayjs('2026-12-14') })
    await open(w)
    await keyOn(input(w).element, 'ArrowDown') // from the field, into the grid
    expect(document.activeElement).toBe(cell('2026-12-14'))
    await keyOn(document.activeElement, 'ArrowRight')
    expect(document.activeElement).toBe(cell('2026-12-15'))
    await keyOn(document.activeElement, 'ArrowDown')
    expect(document.activeElement).toBe(cell('2026-12-22'))
    await keyOn(document.activeElement, 'ArrowLeft')
    expect(document.activeElement).toBe(cell('2026-12-21'))
    await keyOn(document.activeElement, 'PageUp')
    expect(document.activeElement).toBe(cell('2026-11-21'))
    await keyOn(document.activeElement, 'PageDown')
    expect(document.activeElement).toBe(cell('2026-12-21'))
    await keyOn(document.activeElement, 'PageUp', { shiftKey: true })
    expect(document.activeElement).toBe(cell('2025-12-21'))
    // Roving tabindex: one cell is a tab stop.
    expect(document.body.querySelectorAll('[role="gridcell"][tabindex="0"]')).toHaveLength(1)
    await keyOn(document.activeElement, 'Enter')
    expect(emitted(w)).toHaveLength(1)
    expect(panel()).toBeNull()
    expect(document.activeElement).toBe(input(w).element)
  })

  it('Escape closes the panel, keeps the value and returns focus to the field', async () => {
    const w = mountWith('<IDatePicker :model-value="v" />', { v: dayjs('2026-12-14') })
    await open(w)
    await keyOn(input(w).element, 'ArrowDown')
    await keyOn(document.activeElement, 'Escape')
    expect(panel()).toBeNull()
    expect(emitted(w)).toHaveLength(0)
    expect(document.activeElement).toBe(input(w).element)
  })

  it('disabledDate blocks selection', async () => {
    const disabled = (d: dayjs.Dayjs) => d.day() === 0 || d.isBefore(dayjs('2026-12-10'), 'day')
    const w = mountWith('<IDatePicker :model-value="v" :disabled-date="disabled" />', { v: dayjs('2026-12-14'), disabled })
    await open(w)
    const sunday = cell('2026-12-20')!
    expect(sunday.getAttribute('aria-disabled')).toBe('true')
    await click(sunday)
    await click(cell('2026-12-09'))
    expect(emitted(w)).toHaveLength(0)
    expect(panel()).not.toBeNull()
    await keyOn(input(w).element, 'ArrowDown')
    await keyOn(document.activeElement, 'ArrowDown') // 21 Dec, a Monday
    await keyOn(document.activeElement, 'ArrowLeft') // 20 Dec is disabled but still reachable by keyboard
    await keyOn(document.activeElement, 'Enter')
    expect(emitted(w)).toHaveLength(0)
    await click(cell('2026-12-15'))
    expect(emitted(w)).toHaveLength(1)
  })

  it('types a date and commits it on Enter; an invalid text stays, marked, with the value kept', async () => {
    const v = ref<unknown>(dayjs('2026-12-14'))
    const w = mountWith('<IDatePicker v-model="v" />', { v })
    const el = input(w)
    await el.setValue('2027-01-05')
    await keyOn(el.element, 'Enter')
    expect((v.value as dayjs.Dayjs).format('YYYY-MM-DD')).toBe('2027-01-05')
    await el.setValue('nonsense')
    await el.trigger('blur')
    await flushPromises()
    expect(el.element.value).toBe('nonsense')
    expect(el.attributes('aria-invalid')).toBe('true')
    const message = w.get('[data-part="error"]')
    expect(message.text()).toBe('Use the format YYYY-MM-DD')
    expect(el.attributes('aria-describedby')).toContain(message.attributes('id'))
    expect((v.value as dayjs.Dayjs).format('YYYY-MM-DD')).toBe('2027-01-05')
    await el.setValue('2027-01-06')
    expect(el.attributes('aria-invalid')).toBeUndefined()
  })

  it('clears with allowClear and emits null', async () => {
    const v = ref<unknown>(dayjs('2026-12-14'))
    const w = mountWith('<IDatePicker v-model="v" />', { v })
    await w.get('[data-part="clear"]').trigger('click')
    expect(v.value).toBeNull()
  })

  it('showTime commits on OK with the time chosen', async () => {
    const v = ref<unknown>(dayjs('2026-12-14 08:30:00'))
    const w = mountWith('<IDatePicker v-model="v" show-time />', { v })
    await open(w)
    await click(cell('2026-12-15'))
    expect(panel()).not.toBeNull() // with time, a day alone does not commit
    await click(document.body.querySelector('[role="listbox"][data-column="hour"] [role="option"][data-value="9"]'))
    await click(document.body.querySelector('[data-part="ok"]'))
    expect((v.value as dayjs.Dayjs).format('YYYY-MM-DD HH:mm')).toBe('2026-12-15 09:30')
  })

  it('presets set the value', async () => {
    const v = ref<unknown>(null)
    const presets = [{ label: 'Christmas', value: dayjs('2026-12-25') }]
    const w = mountWith('<IDatePicker v-model="v" :presets="presets" />', { v, presets })
    await open(w)
    await click(document.body.querySelector('[data-part="preset"]'))
    expect((v.value as dayjs.Dayjs).format('YYYY-MM-DD')).toBe('2026-12-25')
  })

  it('month, quarter and year pickers choose a period', async () => {
    const v = ref<unknown>(null)
    const w = mountWith('<IDatePicker v-model="v" picker="month" value-format="YYYY-MM" />', { v })
    await open(w)
    await click(document.body.querySelector('[role="gridcell"][data-month="2026-03"]') ?? document.body.querySelector('[role="gridcell"][data-month$="-03"]'))
    expect(String(v.value)).toMatch(/^\d{4}-03$/)
    const q = ref<unknown>(null)
    const w2 = mountWith('<IDatePicker v-model="q" picker="quarter" value-format="YYYY-[Q]Q" />', { q })
    await open(w2)
    await click(document.body.querySelector('[role="gridcell"][data-quarter$="-Q2"]'))
    expect(String(q.value)).toMatch(/^\d{4}-Q2$/)
  })

  it('vi-VN month names from Intl', async () => {
    const w = mountWith('<IDatePicker :model-value="v" />', { v: dayjs('2026-12-14') }, { locale: () => 'vi-VN' })
    await open(w)
    const intl = (opts: Intl.DateTimeFormatOptions, d: Date) => new Intl.DateTimeFormat('vi-VN', opts).format(d)
    const month = panel()!.querySelector('[data-part="month"]')!
    expect(month.textContent).toBe(intl({ month: 'long' }, new Date(2026, 11, 1)))
    // Its name is the text that is seen, so a person can say it to the computer; what it does is the description.
    expect([month.hasAttribute('aria-label'), month.getAttribute('title')]).toEqual([false, 'Choose a month'])
    const heads = [...panel()!.querySelectorAll('[role="columnheader"] [data-part="weekday"]')].map((h) => h.textContent)
    expect(heads).toEqual([1, 2, 3, 4, 5, 6, 7].map((n) => intl({ weekday: 'short' }, new Date(2026, 11, 13 + n)))) // week starts on Monday
    await click(panel()!.querySelector('[data-part="month"]'))
    const months = [...panel()!.querySelectorAll('[role="gridcell"]')].map((c) => c.textContent!.trim())
    expect(months).toEqual(Array.from({ length: 12 }, (_, i) => intl({ month: 'short' }, new Date(2026, i, 1))))
  })

  it('the field is a combobox that owns a dialog', async () => {
    const w = mountWith('<IDatePicker :model-value="v" aria-label="Start" />', { v: dayjs('2026-12-14') })
    const el = input(w)
    expect(el.attributes('aria-haspopup')).toBe('dialog')
    expect(el.attributes('aria-expanded')).toBe('false')
    await open(w)
    expect(el.attributes('aria-expanded')).toBe('true')
    expect(el.attributes('aria-controls')).toBe(panel()!.id)
    expect(panel()!.querySelector('[role="grid"]')!.getAttribute('aria-labelledby')).toBeTruthy()
  })
})

describe('clearing without the pointer', () => {
  it('emptying the text and pressing Enter or leaving the field clears the value', async () => {
    const v = ref<unknown>(dayjs('2026-12-14'))
    const w = mountWith('<IDatePicker v-model="v" />', { v })
    await input(w).setValue('')
    await keyOn(input(w).element, 'Enter')
    expect(v.value).toBeNull()
    v.value = dayjs('2026-12-14')
    await flushPromises()
    await input(w).setValue('')
    await input(w).trigger('blur')
    await flushPromises()
    expect(v.value).toBeNull()
  })

  it('without allowClear emptied text goes back to the value', async () => {
    const v = ref<unknown>(dayjs('2026-12-14'))
    const w = mountWith('<IDatePicker v-model="v" :allow-clear="false" />', { v })
    await input(w).setValue('')
    await input(w).trigger('blur')
    await flushPromises()
    expect(dayjs.isDayjs(v.value)).toBe(true)
    expect(input(w).element.value).toBe('2026-12-14')
  })

  it('time and range pickers clear the same way', async () => {
    const t = ref<unknown>('08:30')
    const r = ref<unknown>([dayjs('2026-12-10'), dayjs('2026-12-14')])
    const w = mountWith('<ITimePicker v-model="t" format="HH:mm" value-format="HH:mm" /><IRangePicker v-model="r" />', { t, r })
    await input(w, 0).setValue('')
    await input(w, 0).trigger('blur')
    await flushPromises()
    expect(t.value).toBeNull()
    await input(w, 1).setValue('')
    await input(w, 1).trigger('blur')
    await flushPromises()
    expect(r.value).not.toBeNull() // one end emptied: back to the value
    await input(w, 1).setValue('')
    await input(w, 2).setValue('')
    await keyOn(input(w, 2).element, 'Enter')
    expect(r.value).toBeNull()
  })
})

describe('picker panel', () => {
  it('uses the floating layer of the select, with the expressive switches', async () => {
    const w = mountWith('<IDatePicker :model-value="v" />', { v: dayjs('2026-12-14') })
    await open(w)
    const classes = [...panel()!.classList]
    // Same placement classes as the select's list: fixed, the top layer's z-index, the pop-in and the frosted surface.
    for (const c of ['fixed', 'z-(--z-tip)', 'expressive:animate-pop-in', 'depth:bg-glass', 'depth:backdrop-blur-md']) expect(classes, c).toContain(c)
    // Every expressive class sits behind a variant: with the switches off nothing of it applies.
    expect(classes.filter((c) => /pop-in|glass|backdrop|lift/.test(c)).every((c) => /^(expressive|depth):/.test(c))).toBe(true)
    expect(panel()!.querySelector('style')).toBeNull()
  })
})

describe('IRangePicker', () => {
  it('range keeps start before end', async () => {
    const v = ref<unknown>(null)
    const w = mountWith('<IRangePicker v-model="v" />', { v })
    await open(w, 0)
    document.body.querySelector('[data-part="header"]')
    // The month of the field's first open is the current month: use the first enabled in-month cell and a later one.
    const cells = [...document.body.querySelectorAll<HTMLElement>('[role="gridcell"]:not([data-outside])')]
    const early = cells[3]!.dataset.date!
    const late = cells[20]!.dataset.date!
    await click(cell(late)) // the later day first
    await click(cell(early))
    const [start, end] = v.value as dayjs.Dayjs[]
    expect(dayjs.isDayjs(start) && dayjs.isDayjs(end)).toBe(true)
    expect(start!.format('YYYY-MM-DD')).toBe(early)
    expect(end!.format('YYYY-MM-DD')).toBe(late)
    expect(start!.isAfter(end!)).toBe(false)
    expect(panel()).toBeNull()
  })

  it('shows the range between the start and the day under the pointer or focus', async () => {
    const w = mountWith('<IRangePicker :model-value="v" />', { v: [dayjs('2026-12-10'), dayjs('2026-12-14')] })
    await open(w)
    expect(cell('2026-12-12')!.getAttribute('data-in-range')).toBe('true')
    expect(cell('2026-12-15')!.getAttribute('data-in-range')).toBeNull()
  })

  it('formats strings with valueFormat', async () => {
    const v = ref<unknown>(['2026-12-10', '2026-12-14'])
    const w = mountWith('<IRangePicker v-model="v" value-format="YYYY-MM-DD" />', { v })
    expect(input(w, 0).element.value).toBe('2026-12-10')
    expect(input(w, 1).element.value).toBe('2026-12-14')
    await open(w)
    await click(cell('2026-12-20'))
    await click(cell('2026-12-22'))
    expect(v.value).toEqual(['2026-12-20', '2026-12-22'])
  })
})

describe('ITimePicker', () => {
  it('chooses hour, minute and second and commits on OK', async () => {
    const v = ref<unknown>(dayjs('2026-12-14 08:30:15'))
    const w = mountWith('<ITimePicker v-model="v" />', { v })
    expect(input(w).element.value).toBe('08:30:15')
    await open(w)
    await click(document.body.querySelector('[data-column="hour"] [data-value="13"]'))
    await click(document.body.querySelector('[data-column="minute"] [data-value="45"]'))
    await click(document.body.querySelector('[data-part="ok"]'))
    expect((v.value as dayjs.Dayjs).format('HH:mm:ss')).toBe('13:45:15')
  })

  it('steps and 12-hour clock', async () => {
    const w = mountWith('<ITimePicker :model-value="v" use12-hours format="h:mm A" :minute-step="15" />', { v: dayjs('2026-12-14 15:00:00') })
    expect(input(w).element.value).toBe('3:00 PM')
    await open(w)
    const minutes = [...document.body.querySelectorAll('[data-column="minute"] [role="option"]')].map((o) => o.textContent!.trim())
    expect(minutes).toEqual(['00', '15', '30', '45'])
    expect(document.body.querySelector('[data-column="period"] [aria-selected="true"]')!.textContent!.trim()).toBe('PM')
    expect(document.body.querySelector('[data-column="second"]')).toBeNull() // the format has no seconds
  })

  it('arrow keys move in a column', async () => {
    const w = mountWith('<ITimePicker :model-value="v" format="HH:mm" />', { v: dayjs('2026-12-14 08:30:00') })
    await open(w)
    await keyOn(input(w).element, 'ArrowDown')
    expect(document.activeElement!.getAttribute('data-value')).toBe('8')
    await keyOn(document.activeElement, 'ArrowDown')
    expect(document.activeElement!.getAttribute('data-value')).toBe('9')
    await keyOn(document.activeElement, 'ArrowRight')
    expect(document.activeElement!.getAttribute('data-value')).toBe('30')
    await keyOn(document.activeElement, 'Escape')
    expect(panel()).toBeNull()
  })
})

describe('ITimeRangePicker', () => {
  it('auto-swap keeps start before end and says so', async () => {
    const v = ref<unknown>(null)
    const w = mountWith('<ITimeRangePicker v-model="v" format="HH:mm" auto-swap />', { v })
    await open(w, 0)
    await click(document.body.querySelector('[data-column="hour"] [data-value="18"]'))
    await click(document.body.querySelector('[data-part="ok"]'))
    await flushPromises()
    await click(document.body.querySelector('[data-column="hour"] [data-value="9"]'))
    await click(document.body.querySelector('[data-part="ok"]'))
    const [start, end] = v.value as dayjs.Dayjs[]
    expect(start!.format('HH:mm')).toBe('09:00')
    expect(end!.format('HH:mm')).toBe('18:00')
    expect(w.get('[data-part="hint"]').text()).toBe('Swapped')
  })

  it('by default refuses an end before the start: kept, marked, OK off, nothing emitted', async () => {
    const w = mountWith('<ITimeRangePicker v-model="v" format="HH:mm" value-format="HH:mm" />', { v: ref(['08:00', '17:00']) })
    const events = () => w.findComponent(ITimeRangePicker).emitted('update:modelValue') ?? []
    await open(w, 1)
    await click(document.body.querySelector('[data-column="hour"] [data-value="7"]'))
    expect(w.get('[data-part="error"]').text()).toBe('The end is before the start')
    expect(input(w, 1).element.value).toBe('07:00')
    expect(input(w, 1).attributes('aria-invalid')).toBe('true')
    expect(input(w, 1).attributes('aria-describedby')).toContain(w.get('[data-part="error"]').attributes('id'))
    expect(input(w, 0).attributes('aria-invalid')).toBeUndefined()
    expect(document.body.querySelector<HTMLButtonElement>('[data-part="ok"]')!.disabled).toBe(true)
    expect(events()).toHaveLength(0)
    await click(document.body.querySelector('[data-column="hour"] [data-value="18"]'))
    await click(document.body.querySelector('[data-part="ok"]'))
    expect(events()).toEqual([[['08:00', '18:00']]])
  })

  it('a typed end before the start is not emitted; allow-overnight wins over auto-swap', async () => {
    const v = ref<unknown>(['08:00', '17:00'])
    const w = mountWith('<ITimeRangePicker v-model="v" format="HH:mm" value-format="HH:mm" />', { v })
    await input(w, 1).setValue('06:00')
    await keyOn(input(w, 1).element, 'Enter')
    input(w, 1).element.dispatchEvent(new FocusEvent('blur'))
    await flushPromises()
    expect(v.value).toEqual(['08:00', '17:00'])
    expect(input(w, 1).element.value).toBe('06:00')
    expect(input(w, 1).attributes('aria-invalid')).toBe('true')
    await input(w, 1).setValue('09:00')
    await keyOn(input(w, 1).element, 'Enter')
    expect(v.value).toEqual(['08:00', '09:00'])
    const night = ref<unknown>(null)
    const w2 = mountWith('<ITimeRangePicker v-model="v" format="HH:mm" value-format="HH:mm" allow-overnight auto-swap />', { v: night })
    await input(w2, 0).setValue('22:00')
    input(w2, 0).element.dispatchEvent(new FocusEvent('blur', { relatedTarget: input(w2, 1).element }))
    await flushPromises()
    await input(w2, 1).setValue('06:00')
    await keyOn(input(w2, 1).element, 'Enter')
    expect(night.value).toEqual(['22:00', '06:00'])
  })
})

describe('the keyboard through the panel, and typed text', () => {
  const tab = (shiftKey = false) => keyOn(document.activeElement, 'Tab', { shiftKey })
  const part = () => (document.activeElement as HTMLElement).dataset.part
  const until = async (find: () => Element | null) => vi.waitFor(() => expect(document.activeElement).toBe(find()))
  const enter = async (w: W) => {
    await flushPromises() // dayjs is loaded
    input(w).element.focus()
    await keyOn(input(w).element, 'ArrowDown')
  }
  const focusStop = () => document.body.querySelector('[role="gridcell"][tabindex="0"]')
  const leave = async (w: W, i: number, to?: number) => {
    input(w, i).element.dispatchEvent(new FocusEvent('blur', { relatedTarget: to === undefined ? null : input(w, to).element }))
    await flushPromises()
  }

  it('Tab goes through the grid, the columns and the footer, and OK commits a value chosen by keyboard only', async () => {
    const v = ref<unknown>('2026-12-14 08:00:00')
    const w = mountWith('<IDatePicker v-model="v" show-time value-format="YYYY-MM-DD HH:mm:ss" />', { v })
    await enter(w)
    await until(focusStop)
    await keyOn(document.activeElement, 'ArrowRight')
    await until(() => cell('2026-12-15'))
    await keyOn(document.activeElement, 'Enter')
    const seen: Array<string | undefined> = []
    for (let i = 0; i < 5; i++) {
      await tab()
      seen.push(part() ?? (document.activeElement as HTMLElement).parentElement!.dataset.column)
    }
    expect(seen).toEqual(['hour', 'minute', 'second', 'today', 'ok'])
    expect(panel()).not.toBeNull()
    ;(document.activeElement as HTMLElement).click()
    await flushPromises()
    expect(v.value).toBe('2026-12-15 08:00:00')
    expect(panel()).toBeNull()
  })

  it('Shift+Tab reaches the header buttons; the month button moves the focus into the month grid', async () => {
    const w = mountWith('<IDatePicker model-value="2026-12-14" value-format="YYYY-MM-DD" />')
    await enter(w)
    await until(focusStop)
    const seen: Array<string | undefined> = []
    for (let i = 0; i < 6; i++) {
      await tab(true)
      seen.push(part())
    }
    expect(seen).toEqual(['next-year', 'next-month', 'year', 'month', 'prev-month', 'prev-year'])
    for (let i = 0; i < 2; i++) await tab()
    ;(document.activeElement as HTMLElement).click()
    await flushPromises()
    await until(() => document.body.querySelector('[data-month="2026-12"]'))
  })

  it('the panel closes when Tab leaves it, with the focus on the field in the same key press', async () => {
    const w = mountWith('<ITimePicker value-format="HH:mm" format="HH:mm" />')
    await enter(w)
    await until(() => document.body.querySelector('[data-column="hour"] [tabindex="0"]'))
    const event = new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true })
    document.activeElement!.dispatchEvent(event)
    // The browser's own Tab goes on from the field.
    expect(document.activeElement).toBe(input(w).element)
    expect(event.defaultPrevented).toBe(false)
    await flushPromises()
    expect(panel()).toBeNull()
    expect(w.findComponent(ITimePicker).emitted('update:modelValue')).toBeUndefined()
  })

  it('a time range is chosen by keyboard only: OK on the start goes to the columns of the end', async () => {
    const v = ref<unknown>(null)
    const w = mountWith('<ITimeRangePicker v-model="v" value-format="HH:mm" format="HH:mm" />', { v })
    await enter(w)
    const hour = () => document.body.querySelector('[data-column="hour"] [tabindex="0"]')
    await until(hour)
    for (const [i, end] of [[2, false], [3, true]] as const) {
      for (let n = 0; n < i; n++) await keyOn(document.activeElement, 'ArrowDown')
      await keyOn(document.activeElement, 'Enter')
      await tab()
      await tab()
      expect(part()).toBe('ok')
      ;(document.activeElement as HTMLElement).click()
      await flushPromises()
      if (!end) await until(hour)
    }
    expect(v.value).toEqual(['02:00', '03:00'])
  })

  it.each([
    ['IRangePicker', 'YYYY-MM-DD', '2026-12-01', '2026-12-09'],
    ['ITimeRangePicker', 'HH:mm', '08:00', '17:30'],
  ])('%s: a range is typed field by field, with the panel closed or open', async (name, format, start, end) => {
    for (const opened of [false, true]) {
      const v = ref<unknown>(null)
      const w = mountWith(`<${name} v-model="v" value-format="${format}" format="${format}" />`, { v })
      if (opened) await open(w)
      input(w).element.focus()
      await input(w).setValue(start)
      if (opened) await keyOn(input(w).element, 'Tab')
      await leave(w, 0, 1)
      expect(input(w).element.value).toBe(start)
      expect(v.value).toBeNull()
      await input(w, 1).setValue(end)
      await leave(w, 1)
      expect(v.value).toEqual([start, end])
      w.unmount()
    }
  })

  it('range: the end chosen first is kept when the start follows', async () => {
    const v = ref<unknown>(null)
    const w = mountWith('<IRangePicker v-model="v" value-format="YYYY-MM-DD" />', { v })
    await open(w, 1)
    const month = document.body.querySelector<HTMLElement>('[role="gridcell"]:not([data-outside])')!.dataset.date!.slice(0, 7)
    for (const day of ['20', '05']) {
      cell(`${month}-${day}`)!.click()
      await flushPromises()
    }
    expect(v.value).toEqual([`${month}-05`, `${month}-20`])
  })

  it('a time between the steps still has a tab stop in its column', async () => {
    const w = mountWith('<ITimePicker model-value="10:07" format="HH:mm" value-format="HH:mm" :minute-step="5" />')
    await open(w)
    expect(document.body.querySelectorAll('[data-column="minute"] [tabindex="0"]')).toHaveLength(1)
  })

  it('refuses a typed time that does not exist', async () => {
    const w = mountWith('<ITimePicker model-value="10:00" format="HH:mm" value-format="HH:mm" />')
    await input(w).setValue('10:99')
    await leave(w, 0)
    expect(input(w).element.value).toBe('10:99')
    expect(input(w).attributes('aria-invalid')).toBe('true')
    expect(w.findComponent(ITimePicker).emitted('update:modelValue')).toBeUndefined()
  })

  it('a week shows the year it belongs to', () => {
    const w = mountWith('<IDatePicker picker="week" model-value="2025-12-29" value-format="YYYY-MM-DD" />')
    expect(input(w).element.value).toBe('2026-W01')
  })
})

describe('IRangePicker: a new range typed with Enter over an old one', () => {
  const OLD = ['2030-03-01', '2030-03-31']
  const setup = async (opened: boolean) => {
    const v = ref<unknown>(OLD)
    const changes = vi.fn()
    const w = mountWith('<IRangePicker v-model="v" value-format="YYYY-MM-DD" @change="changes" />', { v, changes })
    await flushPromises()
    const enter = async (i: 0 | 1, text: string) => {
      if (opened) await open(w, i)
      await input(w, i).setValue(text)
      await keyOn(input(w, i).element, 'Enter')
    }
    const leave = async (i: 0 | 1, to: 0 | 1 | null = null) => {
      input(w, i).element.dispatchEvent(new FocusEvent('blur', { relatedTarget: to === null ? null : input(w, to).element }))
      await flushPromises()
    }
    const shown = () => [input(w, 0).element.value, input(w, 1).element.value]
    return { w, v, changes, enter, leave, shown }
  }

  describe.each([['closed', false], ['open', true]] as const)('with the panel %s', (_, opened) => {
    it('a later range: the typed start is kept until the end follows', async () => {
      const { v, changes, enter, leave, shown } = await setup(opened)
      await enter(0, '2030-06-01')
      expect(shown()).toEqual(['2030-06-01', '2030-03-31'])
      expect(changes).not.toHaveBeenCalled()
      await leave(0, 1)
      expect(changes).not.toHaveBeenCalled()
      await enter(1, '2030-06-30')
      expect(v.value).toEqual(['2030-06-01', '2030-06-30'])
      expect(changes).toHaveBeenCalledTimes(1)
    })

    it('an earlier range, the end first: the typed end is kept until the start follows', async () => {
      const { v, changes, enter } = await setup(opened)
      await enter(1, '2030-01-31')
      expect(changes).not.toHaveBeenCalled()
      await enter(0, '2030-01-01')
      expect(v.value).toEqual(['2030-01-01', '2030-01-31'])
      expect(changes).toHaveBeenCalledTimes(1)
    })

    it('a start that is typed twice before the end', async () => {
      const { v, enter } = await setup(opened)
      await enter(0, '2030-06-01')
      await enter(0, '2030-06-02')
      await enter(1, '2030-06-30')
      expect(v.value).toEqual(['2030-06-02', '2030-06-30'])
    })
  })

  it('Enter commits at once when the pair is in order', async () => {
    const { v, changes, enter } = await setup(false)
    await enter(0, '2030-03-10')
    expect(v.value).toEqual(['2030-03-10', '2030-03-31'])
    expect(changes).toHaveBeenCalledTimes(1)
  })

  it('two typed ends in the wrong order swap', async () => {
    const { v, changes, enter } = await setup(false)
    await enter(0, '2030-06-30')
    await enter(1, '2030-06-01')
    expect(v.value).toEqual(['2030-06-01', '2030-06-30'])
    expect(changes).toHaveBeenCalledTimes(1)
  })

  it('leaving the control after one end commits the pair, in order, once', async () => {
    const { v, changes, enter, leave } = await setup(false)
    await enter(0, '2030-06-01')
    await leave(0)
    expect(v.value).toEqual(['2030-03-31', '2030-06-01'])
    expect(changes).toHaveBeenCalledTimes(1)
  })

  it('Escape in the open panel drops the typed end', async () => {
    const { w, v, changes, enter, leave, shown } = await setup(true)
    await enter(0, '2030-06-01')
    await keyOn(input(w).element, 'Escape')
    await leave(0)
    expect(shown()).toEqual(OLD)
    expect(v.value).toEqual(OLD)
    expect(changes).not.toHaveBeenCalled()
  })
})

describe('ITimeRangePicker: a new range typed over an old one', () => {
  const OLD = ['08:00', '10:00']
  const setup = async (attrs: string, opened = false, value: string[] | null = OLD) => {
    const v = ref<unknown>(value)
    const changes = vi.fn()
    const w = mountWith(`<ITimeRangePicker v-model="v" format="HH:mm" value-format="HH:mm" ${attrs} @change="changes" />`, { v, changes })
    await flushPromises()
    const leave = async (i: 0 | 1, to: 0 | 1 | null = null) => {
      input(w, i).element.dispatchEvent(new FocusEvent('blur', { relatedTarget: to === null ? null : input(w, to).element }))
      await flushPromises()
    }
    /** Type one end and go to `to`: read by Enter, or by leaving the field. */
    const put = async (key: string, i: 0 | 1, text: string, to: 0 | 1 | null) => {
      if (opened) await open(w, i)
      await input(w, i).setValue(text)
      await keyOn(input(w, i).element, key)
      await leave(i, to)
    }
    const shown = () => [input(w, 0).element.value, input(w, 1).element.value]
    const hint = () => w.get('[data-part="hint"]').text()
    return { w, v, changes, put, leave, shown, hint }
  }
  const KEYS = [['Enter', false], ['Enter', true], ['Tab', false], ['Tab', true]] as const

  describe.each(['auto-swap', ''])('[%s]', (attrs) => {
    it.each(KEYS)('with %s keeps both times (panel open: %s)', async (key, opened) => {
      const later = await setup(attrs, opened)
      await later.put(key, 0, '14:00', 1)
      expect(later.shown()).toEqual(['14:00', '10:00'])
      expect(later.changes).not.toHaveBeenCalled()
      await later.put(key, 1, '16:00', null)
      expect(later.v.value).toEqual(['14:00', '16:00'])
      expect(later.changes).toHaveBeenCalledTimes(1)
      const earlier = await setup(attrs, opened)
      await earlier.put(key, 1, '06:00', 0)
      expect(earlier.changes).not.toHaveBeenCalled()
      await earlier.put(key, 0, '05:00', null)
      expect(earlier.v.value).toEqual(['05:00', '06:00'])
      expect(earlier.changes).toHaveBeenCalledTimes(1)
    })

    it('Escape in the open panel drops the typed end', async () => {
      const { w, v, changes, leave, shown } = await setup(attrs, true)
      await open(w, 0)
      await input(w, 0).setValue('14:00')
      await keyOn(input(w, 0).element, 'Enter')
      expect(shown()).toEqual(['14:00', '10:00'])
      await keyOn(input(w, 0).element, 'Escape')
      await leave(0)
      expect(shown()).toEqual(OLD)
      expect(v.value).toEqual(OLD)
      expect(changes).not.toHaveBeenCalled()
    })
  })

  it.each(['Enter', 'Tab'])('one typed end, then leaving with %s: auto-swap swaps and says so, the default refuses', async (key) => {
    const swap = await setup('auto-swap')
    await swap.put(key, 0, '14:00', null)
    expect(swap.v.value).toEqual(['10:00', '14:00'])
    expect(swap.changes).toHaveBeenCalledTimes(1)
    expect(swap.hint()).toBe('Swapped')
    const refuse = await setup('')
    await refuse.put(key, 0, '14:00', null)
    expect(refuse.v.value).toEqual(OLD)
    expect(refuse.changes).not.toHaveBeenCalled()
    expect(refuse.shown()).toEqual(['14:00', '10:00'])
    expect(refuse.w.get('[data-part="error"]').text()).toBe('The end is before the start')
  })

  it('auto-swap: a value that the page takes away takes "Swapped" with it, and a later value does not bring it back', async () => {
    const { v, put, hint } = await setup('auto-swap', false, ['08:00', '17:30'])
    await put('Enter', 1, '07:00', null)
    expect(hint()).toBe('Swapped')
    v.value = null
    await flushPromises()
    expect(hint()).toBe('')
    v.value = ['09:00', '10:00']
    await flushPromises()
    expect(hint()).toBe('')
  })

  it('auto-swap: Enter alone gives nothing and keeps the typed end in its field; leaving swaps and says so', async () => {
    const { w, v, changes, leave, shown, hint } = await setup('auto-swap', false, ['08:00', '17:30'])
    await input(w, 1).setValue('07:00')
    await keyOn(input(w, 1).element, 'Enter')
    expect(changes).not.toHaveBeenCalled()
    expect(v.value).toEqual(['08:00', '17:30'])
    expect(shown()).toEqual(['08:00', '07:00'])
    await leave(1)
    expect(v.value).toEqual(['07:00', '08:00'])
    expect(changes).toHaveBeenCalledTimes(1)
    expect(hint()).toBe('Swapped')
  })

  it('auto-swap swaps two typed ends, and does not say so while a new end waits', async () => {
    const { v, put, hint } = await setup('auto-swap')
    await put('Enter', 0, '16:00', 1)
    await put('Enter', 1, '14:00', 0)
    expect(v.value).toEqual(['14:00', '16:00'])
    expect(hint()).toBe('Swapped')
    await put('Enter', 0, '18:00', 1)
    expect(hint()).toBe('')
    expect(v.value).toEqual(['14:00', '16:00'])
  })

  it.each(['Enter', 'Tab'])('with no old value %s waits for the other end', async (key) => {
    const { v, changes, put } = await setup('auto-swap', false, null)
    await put(key, 0, '14:00', 1)
    expect(changes).not.toHaveBeenCalled()
    await put(key, 1, '16:00', null)
    expect(v.value).toEqual(['14:00', '16:00'])
  })

  it.each(['Enter', 'Tab'])('allow-overnight keeps each end where it was typed with %s', async (key) => {
    const both = await setup('allow-overnight auto-swap')
    await both.put(key, 0, '14:00', 1)
    await both.put(key, 1, '16:00', null)
    expect(both.v.value).toEqual(['14:00', '16:00'])
    const one = await setup('allow-overnight auto-swap')
    await one.put(key, 0, '14:00', null)
    expect(one.v.value).toEqual(['14:00', '10:00'])
    expect(one.hint()).toBe('Next day')
  })
})

describe('draft, commit and cancel', () => {
  const outside = async () => {
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    await flushPromises()
  }
  const blurTo = async (w: W, i: number, to: Element | null = null) => {
    input(w, i).element.dispatchEvent(new FocusEvent('blur', { relatedTarget: to }))
    await flushPromises()
  }
  const hour = (n: number) => click(document.body.querySelector(`[data-column="hour"] [data-value="${n}"]`))
  const ok = () => click(document.body.querySelector('[data-part="ok"]'))
  const mounted = (tag: string, attrs: string, value: unknown) => {
    const v = ref<unknown>(value)
    const changes = vi.fn()
    const w = mountWith(`<${tag} v-model="v" ${attrs} @change="changes" />`, { v, changes })
    return { w, v, changes }
  }
  const cases = [
    {
      tag: 'IDatePicker', attrs: 'show-time value-format="YYYY-MM-DD HH:mm"  format="YYYY-MM-DD HH:mm"', value: '2026-12-14 08:00' as unknown,
      choose: () => hour(9), done: '2026-12-14 09:00' as unknown,
    },
    { tag: 'ITimePicker', attrs: 'value-format="HH:mm" format="HH:mm"', value: '08:00', choose: () => hour(9), done: '09:00' },
    {
      tag: 'IRangePicker', attrs: 'show-time value-format="YYYY-MM-DD HH:mm" format="YYYY-MM-DD HH:mm"', value: ['2026-12-10 08:00', '2026-12-14 08:00'],
      choose: () => hour(7), done: ['2026-12-10 07:00', '2026-12-14 08:00'],
    },
    { tag: 'ITimeRangePicker', attrs: 'value-format="HH:mm" format="HH:mm"', value: ['08:00', '17:00'], choose: () => hour(9), done: ['09:00', '17:00'] },
  ]
  const fields = (w: W) => w.findAll<HTMLInputElement>('input[role="combobox"]').map((i) => i.element.value)

  describe.each(cases)('$tag', ({ tag, attrs, value, choose, done }) => {
    it('Escape drops the draft: nothing is emitted and the field is restored', async () => {
      const { w, v, changes } = mounted(tag, attrs, value)
      await flushPromises()
      const before = fields(w)
      await open(w)
      await choose()
      expect(changes).not.toHaveBeenCalled()
      await keyOn(input(w).element, 'Escape')
      await blurTo(w, 0)
      expect(panel()).toBeNull()
      expect(fields(w)).toEqual(before)
      expect(v.value).toEqual(value)
      expect(changes).not.toHaveBeenCalled()
    })

    it('a press outside takes the draft, once', async () => {
      const { w, v, changes } = mounted(tag, attrs, value)
      await flushPromises()
      await open(w)
      await choose()
      await outside()
      await blurTo(w, 0)
      expect(panel()).toBeNull()
      expect(v.value).toEqual(done)
      expect(changes).toHaveBeenCalledTimes(1)
    })

    it('Escape drops typed text, also when it was refused and the panel is closed', async () => {
      const { w, changes } = mounted(tag, attrs, value)
      await flushPromises()
      const before = fields(w)
      await open(w)
      await input(w).setValue('nonsense')
      await keyOn(input(w).element, 'Escape')
      await blurTo(w, 0)
      expect(fields(w)).toEqual(before)
      expect(input(w).attributes('aria-invalid')).toBeUndefined()
      await input(w).setValue('nonsense')
      await blurTo(w, 0)
      expect(input(w).attributes('aria-invalid')).toBe('true')
      const escape = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
      input(w).element.dispatchEvent(escape)
      await flushPromises()
      // The key is used up: a dialog around the field stays open. The next one is for the dialog.
      expect(escape.defaultPrevented).toBe(true)
      expect(fields(w)).toEqual(before)
      expect(input(w).attributes('aria-invalid')).toBeUndefined()
      const next = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
      input(w).element.dispatchEvent(next)
      expect(next.defaultPrevented).toBe(false)
      expect(changes).not.toHaveBeenCalled()
    })

    it('a press outside reads typed text: refused text stays with its reason, and a value is committed once', async () => {
      const { w, v, changes } = mounted(tag, attrs, value)
      await flushPromises()
      await open(w)
      await input(w).setValue('nonsense')
      await outside()
      await blurTo(w, 0)
      expect(panel()).toBeNull()
      expect(input(w).element.value).toBe('nonsense')
      expect(input(w).attributes('aria-invalid')).toBe('true')
      expect(v.value).toEqual(value)
      expect(changes).not.toHaveBeenCalled()
      await open(w)
      // `done` as the first field shows it.
      await input(w).setValue(([] as string[]).concat(done as string)[0]!)
      await outside()
      await blurTo(w, 0)
      expect(v.value).toEqual(done)
      expect(changes).toHaveBeenCalledTimes(1)
    })

    it('OK commits once; Tab out commits a complete draft once', async () => {
      const first = mounted(tag, attrs, value)
      await open(first.w)
      await choose()
      await ok()
      if (tag === 'ITimeRangePicker') await ok()
      expect(first.v.value).toEqual(done)
      expect(first.changes).toHaveBeenCalledTimes(1)
      first.w.unmount()
      const second = mounted(tag, attrs, value)
      await open(second.w)
      await choose()
      input(second.w).element.focus()
      await keyOn(input(second.w).element, 'Tab', { shiftKey: true })
      await blurTo(second.w, 0)
      expect(second.v.value).toEqual(done)
      expect(second.changes).toHaveBeenCalledTimes(1)
    })
  })

  it('date: the click on a day commits once; Escape and a press outside emit nothing', async () => {
    const { w, v, changes } = mounted('IDatePicker', 'value-format="YYYY-MM-DD"', '2026-12-14')
    await open(w)
    await keyOn(input(w).element, 'Escape')
    await open(w)
    await outside()
    expect(changes).not.toHaveBeenCalled()
    await open(w)
    await click(cell('2026-12-15'))
    expect(v.value).toBe('2026-12-15')
    expect(changes).toHaveBeenCalledTimes(1)
  })

  it('week: a typed week is refused with a way out, not with a format that is refused too', async () => {
    const { w, changes } = mounted('IDatePicker', 'picker="week"', dayjs('2026-12-14'))
    await input(w).setValue('2026-W52')
    await blurTo(w, 0)
    expect(w.get('[data-part="error"]').text()).toBe('Choose it in the calendar')
    expect(changes).not.toHaveBeenCalled()
  })

  it('a value format with month names is read back too, in the locale of the plugin', async () => {
    const v = ref<unknown>('15 Tháng 1 2026')
    const w = mountWith('<IDatePicker v-model="v" value-format="D MMM YYYY" format="D MMM YYYY" />', { v }, { locale: () => 'vi-VN' })
    expect(input(w).element.value).toBe('15 Tháng 1 2026')
    await input(w).setValue('16 THÁNG 2 2026')
    await blurTo(w, 0)
    expect(v.value).toBe('16 Tháng 2 2026')
    await input(w).setValue('16 Feb 2026')
    await blurTo(w, 0)
    expect(w.get('[data-part="error"]').text()).toMatch(/^Use the format \d+ Tháng \d+ \d{4}$/)
  })

  it.each([
    ['IRangePicker', 'YYYY-MM-DD', ['2026-12-01', '2026-12-05'], ['2026-12-02', '2026-12-08']],
    ['ITimeRangePicker', 'HH:mm', ['08:00', '17:00'], ['09:00', '18:00']],
  ])('%s: typing both ends commits once, when the focus leaves the control', async (tag, format, value, next) => {
    const { w, v, changes } = mounted(tag, `value-format="${format}" format="${format}"`, value)
    await open(w)
    await input(w).setValue(next[0])
    await keyOn(input(w).element, 'Tab')
    await blurTo(w, 0, input(w, 1).element)
    expect(changes).not.toHaveBeenCalled()
    await input(w, 1).setValue(next[1])
    await blurTo(w, 1)
    expect(v.value).toEqual(next)
    expect(changes).toHaveBeenCalledTimes(1)
  })
})
