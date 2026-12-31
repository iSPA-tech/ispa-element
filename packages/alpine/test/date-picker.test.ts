import Alpine from 'alpinejs'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ispaDatePicker } from '../src/date-picker.ts'
import { flush, mount } from './alpine.ts'

// The coordinator registers the component in the plugin; the test registers it itself so it does not depend on that.
Alpine.data('ispaDatePicker', ispaDatePicker)

beforeEach(() => {
  document.documentElement.lang = 'en'
  // The calendar opens on today when there is no value: fix the date, leave the timers alone.
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 11, 14, 10, 0, 0))
})
afterEach(() => {
  vi.useRealTimers()
  document.body.innerHTML = ''
  document.documentElement.lang = ''
})

const CLASSES = 'data-cls-cell="cell" data-cls-cell-block="cell-block" data-cls-selected="sel" data-cls-range="in-range" data-cls-today="today" data-cls-blocked="blocked" data-cls-outside="outside" data-cls-head="head" data-cls-label="label" data-cls-decade="decade" data-cls-row="row" data-cls-weekday="weekday" data-cls-grid-days="gd" data-cls-grid-months="gm" data-cls-grid-quarters="gq" data-cls-option="option" data-cls-option-selected="opt-sel" data-cls-column="column" data-cls-active-input="active"'

/** The markup the Blade view renders (see date-picker.blade.php), small enough to read. */
function single(config: Record<string, unknown>, text = '2026-12-14', name = 'when') {
  const json = JSON.stringify({ picker: 'date', format: 'YYYY-MM-DD', valueFormat: 'YYYY-MM-DD', value: text || null, allowClear: true, ...config })
  return `
  <span x-data='ispaDatePicker(${json})' data-size="base">
    <span data-part="field">
      <input data-part="input" type="text" name="${name}" value="${text}" />
      <button data-part="clear" type="button" hidden></button>
      <svg data-part="icon"></svg>
    </span>
    ${panel()}
  </span>`
}

function range(config: Record<string, unknown>) {
  const json = JSON.stringify({ range: true, picker: 'date', format: 'YYYY-MM-DD', valueFormat: 'YYYY-MM-DD', value: null, allowClear: true, ...config })
  return `
  <span x-data='ispaDatePicker(${json})' data-size="base">
    <span data-part="field">
      <input data-part="start" type="text" name="stay[0]" value="" />
      <input data-part="end" type="text" name="stay[1]" value="" />
      <button data-part="clear" type="button" hidden></button>
      <svg data-part="icon"></svg>
    </span>
    ${panel()}
  </span>`
}

function panel() {
  return `
    <div id="p1" data-part="panel" role="dialog" hidden ${CLASSES}
      data-label-previous-year="Previous year" data-label-previous-decade="Previous decade" data-label-next-year="Next year" data-label-next-decade="Next decade">
      <div data-part="calendar">
        <button type="button" data-part="prev-year" aria-label="Previous year"></button>
        <button type="button" data-part="prev-month" aria-label="Previous month"></button>
        <span data-part="head" id="p1-head">
          <button type="button" data-part="month"></button>
          <button type="button" data-part="year"></button>
          <span data-part="decade" hidden></span>
        </span>
        <button type="button" data-part="next-month" aria-label="Next month"></button>
        <button type="button" data-part="next-year" aria-label="Next year"></button>
        <div role="grid" data-part="grid" aria-labelledby="p1-head"></div>
      </div>
      <div data-part="footer"><button type="button" data-part="today">Today</button><button type="button" data-part="ok" hidden>OK</button></div>
    </div>`
}

const cell = (host: HTMLElement, date: string) => host.querySelector<HTMLElement>(`[role="gridcell"][data-date="${date}"]`)!
const key = (target: Element, name: string, init: KeyboardEventInit = {}) => target.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...init }))
const open = async (host: HTMLElement, selector = 'input[data-part]') => {
  host.querySelector<HTMLInputElement>(selector)!.click()
  await flush()
}
const panelOf = (host: HTMLElement) => host.querySelector<HTMLElement>('[data-part="panel"]')!
const visible = (host: HTMLElement) => host.querySelector<HTMLInputElement>('input[data-part="input"], input[data-part="start"]')!
const hidden = (host: HTMLElement) => [...host.querySelectorAll<HTMLInputElement>('input[type="hidden"]')]

describe('ispaDatePicker', () => {
  it('moves the name to a hidden input that holds the value-format value', async () => {
    const host = await mount(single({ format: 'DD/MM/YYYY' }, '14/12/2026'))
    // The text is in the display format; the hidden input posts the value format.
    expect(visible(host).hasAttribute('name')).toBe(false)
    const [value] = hidden(host)
    expect(value!.name).toBe('when')
    expect(value!.value).toBe('2026-12-14')
    expect(visible(host).getAttribute('role')).toBe('combobox')
    expect(visible(host).getAttribute('aria-expanded')).toBe('false')
    expect(visible(host).getAttribute('aria-controls')).toBe('p1')
  })

  it('date picker arrows move by day, PageUp by month, Enter chooses', async () => {
    const host = await mount(single({}))
    await open(host)
    expect(panelOf(host).hidden).toBe(false)
    expect(visible(host).getAttribute('aria-expanded')).toBe('true')

    key(visible(host), 'ArrowDown')
    await flush()
    expect((document.activeElement as HTMLElement).dataset.date).toBe('2026-12-14')

    key(document.activeElement!, 'ArrowRight')
    await flush()
    expect((document.activeElement as HTMLElement).dataset.date).toBe('2026-12-15')
    key(document.activeElement!, 'ArrowDown')
    await flush()
    expect((document.activeElement as HTMLElement).dataset.date).toBe('2026-12-22')
    key(document.activeElement!, 'PageUp')
    await flush()
    expect((document.activeElement as HTMLElement).dataset.date).toBe('2026-11-22')
    key(document.activeElement!, 'PageDown', { shiftKey: true })
    await flush()
    expect((document.activeElement as HTMLElement).dataset.date).toBe('2027-11-22')
    key(document.activeElement!, 'PageUp', { shiftKey: true })
    await flush()

    key(document.activeElement!, 'Enter')
    await flush()
    expect(visible(host).value).toBe('2026-11-22')
    expect(hidden(host)[0]!.value).toBe('2026-11-22')
    expect(panelOf(host).hidden).toBe(true)
    expect(document.activeElement).toBe(visible(host))
  })

  it('reports the chosen value with a change event and keeps the bound model', async () => {
    const host = await mount(`<div x-data="{ day: '2026-12-14' }">${single({}).replace("x-data='ispaDatePicker(", "x-modelable=\"model\" x-model=\"day\" x-data='ispaDatePicker(")}</div>`)
    const root = host.querySelector<HTMLElement>('[x-model]')!
    const seen: unknown[] = []
    root.addEventListener('change', (e) => seen.push((e as CustomEvent).detail))
    await open(host)
    cell(host, '2026-12-20').click()
    await flush()
    expect(seen).toEqual(['2026-12-20'])
    expect((host.firstElementChild as HTMLElement & { _x_dataStack: Array<{ day: string }> })._x_dataStack[0]!.day).toBe('2026-12-20')
  })

  it('disabled dates from a data list cannot be chosen', async () => {
    const host = await mount(single({ disabledDates: ['2026-12-15', ['2026-12-20', '2026-12-22']], min: '2026-12-05', max: '2026-12-28' }))
    await open(host)
    for (const day of ['2026-12-15', '2026-12-20', '2026-12-21', '2026-12-22', '2026-12-04', '2026-12-29']) {
      expect(cell(host, day).getAttribute('aria-disabled'), day).toBe('true')
    }
    expect(cell(host, '2026-12-16').hasAttribute('aria-disabled')).toBe(false)

    cell(host, '2026-12-15').click()
    await flush()
    expect(visible(host).value).toBe('2026-12-14')
    expect(panelOf(host).hidden).toBe(false)

    // The keyboard reaches a blocked day but cannot choose it.
    key(visible(host), 'ArrowDown')
    await flush()
    key(document.activeElement!, 'ArrowRight')
    await flush()
    expect((document.activeElement as HTMLElement).dataset.date).toBe('2026-12-15')
    key(document.activeElement!, 'Enter')
    await flush()
    expect(visible(host).value).toBe('2026-12-14')

    // A blocked day that is typed stays, refused.
    visible(host).value = '2026-12-21'
    key(visible(host), 'Enter')
    await flush()
    expect([visible(host).value, visible(host).validationMessage]).toEqual(['2026-12-21', 'This date is not available'])
  })

  it('vi month names from Intl', async () => {
    document.documentElement.lang = 'vi'
    const host = await mount(single({ format: 'DD/MM/YYYY' }, '14/12/2026'))
    await open(host)
    const month = new Intl.DateTimeFormat('vi', { month: 'long' }).format(new Date(2026, 11, 1))
    expect(host.querySelector('[data-part="month"]')!.textContent).toBe(month)
    expect(month).not.toBe(new Intl.DateTimeFormat('en', { month: 'long' }).format(new Date(2026, 11, 1)))
    const weekdays = [...host.querySelectorAll('[data-part="weekday"]')].map((el) => el.textContent)
    const f = new Intl.DateTimeFormat('vi', { weekday: 'short' })
    expect(weekdays).toHaveLength(7)
    expect(weekdays).toContain(f.format(new Date(2026, 11, 14)))
    // The month grid lists the 12 names.
    ;(host.querySelector('[data-part="month"]') as HTMLElement).click()
    await flush()
    const names = [...host.querySelectorAll('[role="gridcell"]')].map((el) => el.textContent)
    expect(names).toHaveLength(12)
    expect(names[11]).toBe(new Intl.DateTimeFormat('vi', { month: 'short' }).format(new Date(2026, 11, 1)))
  })

  it('commits typed text with Enter and clears with the clear button', async () => {
    const host = await mount(single({ format: 'DD/MM/YYYY' }, '14/12/2026'))
    const input = visible(host)
    input.value = '25/12/2026'
    key(input, 'Enter')
    await flush()
    expect(hidden(host)[0]!.value).toBe('2026-12-25')
    input.value = '31/02/2026'
    key(input, 'Enter')
    await flush()
    expect([input.value, input.validationMessage]).toEqual(['31/02/2026', 'Use the format DD/MM/YYYY'])

    const clear = host.querySelector<HTMLButtonElement>('[data-part="clear"]')!
    expect(clear.hidden).toBe(false)
    clear.click()
    await flush()
    expect(input.value).toBe('')
    expect(hidden(host)[0]!.value).toBe('')
    expect(clear.hidden).toBe(true)
  })

  it('Escape closes and keeps the value', async () => {
    const host = await mount(single({}))
    await open(host)
    key(visible(host), 'Escape')
    await flush()
    expect(panelOf(host).hidden).toBe(true)
    expect(visible(host).value).toBe('2026-12-14')
  })

  it('range keeps start before end', async () => {
    const host = await mount(range({}))
    const [start, end] = [...host.querySelectorAll<HTMLInputElement>('input[type="text"]')]
    start!.click()
    await flush()
    cell(host, '2026-12-20').click()
    await flush()
    // The first day is the start; the panel stays open for the end.
    expect(panelOf(host).hidden).toBe(false)
    expect(start!.value).toBe('2026-12-20')
    cell(host, '2026-12-10').click()
    await flush()
    expect(panelOf(host).hidden).toBe(true)
    expect(start!.value).toBe('2026-12-10')
    expect(end!.value).toBe('2026-12-20')
    const posted = hidden(host).map((el) => [el.name, el.value])
    expect(posted).toEqual([['stay[0]', '2026-12-10'], ['stay[1]', '2026-12-20']])
  })

  it('range marks the days between start and the day under the pointer', async () => {
    const host = await mount(range({ value: ['2026-12-10', '2026-12-12'] }))
    host.querySelector<HTMLInputElement>('input[data-part="start"]')!.click()
    await flush()
    expect(cell(host, '2026-12-11').dataset.inRange).toBe('true')
    expect(cell(host, '2026-12-10').dataset.rangeEdge).toBe('true')
    expect(cell(host, '2026-12-13').dataset.inRange).toBeUndefined()
  })

it('a month picker starts on the month grid and posts the first day', async () => {
    const host = await mount(single({ picker: 'month', format: 'YYYY-MM' }, '2026-12'))
    await open(host)
    const months = host.querySelectorAll('[role="gridcell"]')
    expect(months).toHaveLength(12)
    ;(months[2] as HTMLElement).click()
    await flush()
    expect(hidden(host)[0]!.value).toBe('2026-03-01')
    expect(visible(host).value).toBe('2026-03')
  })
})

describe('the keyboard through the panel, and typed text', () => {
  const press = (name: string, init: KeyboardEventInit = {}) => {
    const event = new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...init })
    document.activeElement!.dispatchEvent(event)
    return event
  }
  const part = () => (document.activeElement as HTMLElement).dataset.part
  const leave = (el: HTMLElement, to: HTMLElement | null = null) => el.dispatchEvent(new FocusEvent('blur', { relatedTarget: to }))
  const outside = () => document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }))

  it('Tab and Shift+Tab go through the panel; leaving it closes the panel with the focus on the field', async () => {
    const host = await mount(single({}, '2026-12-14'))
    const input = visible(host)
    input.focus()
    press('ArrowDown')
    await flush()
    expect(document.activeElement).toBe(cell(host, '2026-12-14'))
    const back = Array.from({ length: 6 }, () => (press('Tab', { shiftKey: true }), part()))
    expect(back).toEqual(['next-year', 'next-month', 'year', 'month', 'prev-month', 'prev-year'])
    // The month button leaves with its press, so the focus goes into the month grid.
    press('Tab')
    press('Tab')
    ;(document.activeElement as HTMLElement).click()
    await flush()
    expect((document.activeElement as HTMLElement).dataset.month).toBe('2026-12')
    press('Tab')
    expect(part()).toBe('today')
    expect(panelOf(host).hidden).toBe(false)
    const last = press('Tab')
    expect(last.defaultPrevented).toBe(false)
    expect(document.activeElement).toBe(input)
    expect(panelOf(host).hidden).toBe(true)
  })

  it('reads the month names back that it writes, in the language of the page', async () => {
    document.documentElement.lang = 'vi'
    const host = await mount(single({ format: 'D MMMM YYYY' }, '2026-12-14'))
    const input = visible(host)
    expect(input.value).toBe('14 Tháng 12 2026')
    input.focus()
    input.value = '16 tháng 1 2026'
    press('Enter')
    await flush()
    expect(host.querySelector<HTMLInputElement>('input[type="hidden"]')!.value).toBe('2026-01-16')
    document.documentElement.lang = ''
  })

  it('keeps the part of the value that the format does not show', async () => {
    const host = await mount(single({ format: 'D MMM', value: '2024-05-05' }, '5 May'))
    const input = visible(host)
    input.focus()
    input.value = '6 May'
    press('Enter')
    await flush()
    expect(host.querySelector<HTMLInputElement>('input[type="hidden"]')!.value).toBe('2024-05-06')
  })

  it('takes the other formats that the page allows, and disables the posted value for a text that none has', async () => {
    const host = await mount(single({ format: 'D MMM YYYY', inputFormats: ['D/M/YYYY'] }, '14 Dec 2026'))
    const input = visible(host)
    const type = async (text: string) => {
      input.value = text
      key(input, 'Enter')
      await flush()
    }
    await type('31/12/2026')
    expect([input.value, hidden(host)[0]!.value]).toEqual(['31 Dec 2026', '2026-12-31'])
    await type('31/11/2026')
    expect([input.value, hidden(host)[0]!.disabled, input.validity.customError]).toEqual(['31/11/2026', true, true])
    await type('30/11/2026')
    expect([hidden(host)[0]!.value, hidden(host)[0]!.disabled]).toEqual(['2026-11-30', false])
  })

  it('text typed while the panel is open is read when the field is left, by Tab or by a press outside', async () => {
    for (const away of [() => press('Tab'), outside]) {
      const host = await mount(single({}, '2026-12-14'))
      const input = visible(host)
      input.focus()
      await open(host)
      input.value = '2026-12-20'
      away()
      leave(input)
      expect(input.value).toBe('2026-12-20')
      expect(hidden(host).map((h) => h.value)).toEqual(['2026-12-20'])
      host.remove()
    }
    // Escape does not commit.
    const host = await mount(single({}, '2026-12-14'))
    visible(host).focus()
    await open(host)
    visible(host).value = '2026-12-20'
    press('Escape')
    expect(hidden(host).map((h) => h.value)).toEqual(['2026-12-14'])
  })

  it('a range is typed field by field, with the panel closed or open', async () => {
    for (const opened of [false, true]) {
      const host = await mount(range({}))
      const [start, end] = [...host.querySelectorAll<HTMLInputElement>('input[data-part]')].filter((i) => i.type === 'text') as [HTMLInputElement, HTMLInputElement]
      start.focus()
      if (opened) await open(host)
      start.value = '2026-12-01'
      if (opened) press('Tab')
      leave(start, end)
      expect(start.value).toBe('2026-12-01')
      expect(hidden(host).map((h) => h.value)).toEqual(['', ''])
      end.value = '2026-12-09'
      leave(end)
      expect(hidden(host).map((h) => h.value)).toEqual(['2026-12-01', '2026-12-09'])
      host.remove()
    }
  })

  describe('a new range typed over an old one', () => {
    const setup = async () => {
      const host = await mount(range({ value: ['2030-03-01', '2030-03-31'] }))
      const [start, end] = [...host.querySelectorAll<HTMLInputElement>('input[data-part="start"], input[data-part="end"]')] as [HTMLInputElement, HTMLInputElement]
      const posted = () => hidden(host).map((h) => h.value)
      const changes = vi.fn()
      host.addEventListener('change', (event) => event instanceof CustomEvent && changes(event.detail))
      return { host, start, end, posted, changes }
    }

    it.each([['Enter', false], ['Enter', true], ['Tab', false], ['Tab', true]] as const)('with %s keeps both dates (panel open: %s)', async (name, opened) => {
      for (const [first, dates] of [['start', ['2030-06-01', '2030-06-30']], ['end', ['2030-01-01', '2030-01-31']]] as const) {
        const { host, start, end, posted, changes } = await setup()
        const order = first === 'start' ? ([[start, dates[0], end], [end, dates[1], null]] as const) : ([[end, dates[1], start], [start, dates[0], null]] as const)
        for (const [field, text, next] of order) {
          field.focus()
          if (opened) await open(host, `input[data-part="${field.dataset.part}"]`)
          field.value = text
          if (name === 'Enter') key(field, 'Enter')
          else if (opened) press('Tab')
          leave(field, next ?? undefined)
          if (!next) continue
          expect(field.value).toBe(text)
          expect(posted()).toEqual(['2030-03-01', '2030-03-31'])
        }
        expect(posted()).toEqual(dates)
        expect(changes).toHaveBeenCalledTimes(1)
        host.remove()
      }
    })

    it('Escape in the open panel drops the typed end, a press outside commits it', async () => {
      const { host, start, end, posted, changes } = await setup()
      start.focus()
      await open(host, 'input[data-part="start"]')
      start.value = '2030-06-01'
      key(start, 'Enter')
      press('Escape')
      leave(start)
      expect([start.value, end.value]).toEqual(['2030-03-01', '2030-03-31'])
      expect(changes).not.toHaveBeenCalled()
      start.blur()
      await open(host, 'input[data-part="start"]')
      start.value = '2030-06-01'
      key(start, 'Enter')
      outside() // no field has the focus, so none will blur
      expect(posted()).toEqual(['2030-03-31', '2030-06-01'])
    })

    it('two typed ends in the wrong order swap, and one typed end is committed when the focus leaves the control', async () => {
      const both = await setup()
      both.start.value = '2030-06-30'
      key(both.start, 'Enter')
      both.end.value = '2030-06-01'
      key(both.end, 'Enter')
      expect(both.posted()).toEqual(['2030-06-01', '2030-06-30'])
      both.host.remove()
      const one = await setup()
      one.start.value = '2030-06-01'
      key(one.start, 'Enter')
      expect(one.changes).not.toHaveBeenCalled()
      leave(one.start)
      expect(one.posted()).toEqual(['2030-03-31', '2030-06-01'])
      expect(one.changes).toHaveBeenCalledTimes(1)
    })
  })

  it('reads typed text as leniently as the Vue picker', async () => {
    const host = await mount(single({ format: 'M/D/YYYY' }))
    const input = visible(host)
    input.value = '01/05/2026'
    leave(input)
    expect(input.value).toBe('1/5/2026')
    expect(hidden(host)[0]!.value).toBe('2026-01-05')
  })

  it('range: the end chosen first is kept when the start follows', async () => {
    const host = await mount(range({}))
    await open(host, 'input[data-part="end"]')
    const month = host.querySelector<HTMLElement>('[role="gridcell"][tabindex="0"]')!.dataset.date!.slice(0, 7)
    cell(host, `${month}-20`).click()
    cell(host, `${month}-05`).click()
    await flush()
    expect(hidden(host).map((h) => h.value)).toEqual([`${month}-05`, `${month}-20`])
  })
})

it.each([['composing', true], ['Safari, after compositionend', false]])('a key of an input method reads nothing and leaves the panel open (%s)', async (_name, isComposing) => {
  const host = await mount(single({}))
  const before = hidden(host).map((el) => el.value)
  const input = host.querySelector<HTMLInputElement>('input')!
  input.click()
  await flush()
  input.value = '2026-12-25'
  input.dispatchEvent(new InputEvent('input', { bubbles: true }))
  for (const name of ['Enter', 'Escape']) input.dispatchEvent(new KeyboardEvent('keydown', { key: name, keyCode: 229, isComposing, bubbles: true, cancelable: true }))
  await flush()
  expect(input.value).toBe('2026-12-25')
  expect(hidden(host).map((el) => el.value)).toEqual(before)
  expect(host.querySelector<HTMLElement>('[data-part="panel"]')!.hidden).toBe(false)
})
