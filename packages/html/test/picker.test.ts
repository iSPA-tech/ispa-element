import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import '../src/index.ts'
import type { IspaPicker } from '../src/picker.ts'

vi.mock('@ispa-tech/element-core', async (original) => ({ ...(await original<typeof import('@ispa-tech/element-core')>()), anchorTo: () => () => {}, focusSoon: (find: () => HTMLElement | null) => find()?.focus() }))

const make = (natives: string, tag = '') => {
  document.body.innerHTML = `<form><label for="due">Due</label><ispa-picker class="ispa-picker" ${tag}><span class="ispa-picker__field">${natives}<span class="ispa-picker__suffix"><svg class="ispa-picker__icon"></svg></span></span></ispa-picker></form>`
  const el = document.querySelector<IspaPicker>('ispa-picker')!
  const heard = vi.fn()
  el.addEventListener('change', heard)
  const drawn = [...el.querySelectorAll<HTMLInputElement>('[role="combobox"]')]
  const own = [...el.querySelectorAll<HTMLInputElement>('input:not([role])')]
  return { el, heard, input: drawn[0]!, end: drawn[1]!, native: own[0]!, last: own[1]!, form: document.querySelector('form')!, panel: () => el.querySelector<HTMLElement>('[role="dialog"]') }
}
const key = (el: Element, name: string) => {
  const event = new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true })
  el.dispatchEvent(event)
  return event
}
const day = (iso: string) => document.querySelector<HTMLElement>(`[data-date="${iso}"]`)!
const button = (name: string) => [...document.querySelectorAll('button')].find((el) => el.textContent === name)!
const type = (input: HTMLInputElement, text: string) => {
  input.value = text
  key(input, 'Enter')
}
beforeEach(() => void vi.useFakeTimers({ now: new Date(2026, 11, 25, 9, 5), toFake: ['Date'] }))
afterEach(() => {
  document.body.innerHTML = ''
  document.documentElement.removeAttribute('lang')
  vi.useRealTimers()
})

describe('<ispa-picker>', () => {
  it('stands in for the native input: its label, its state and its value in the format of the field', () => {
    const { native, input } = make('<input type="date" id="due" value="2026-12-14" required>', 'format="DD/MM/YYYY"')
    expect(native.getAttribute('aria-hidden')).toBe('true')
    expect(document.getElementById(input.getAttribute('aria-labelledby')!)?.textContent).toBe('Due')
    expect(input.getAttribute('aria-required')).toBe('true')
    expect(input.value).toBe('14/12/2026')
  })

  it('writes the chosen day into the native input, sends its events and closes', () => {
    const { native, input, heard, form, panel } = make('<input type="date" name="due" value="2026-12-14">')
    input.click()
    expect(day('2026-12-14').getAttribute('aria-selected')).toBe('true')
    expect(day('2026-12-25').getAttribute('aria-current')).toBe('date')
    day('2026-12-20').click()
    expect(new FormData(form).get('due')).toBe('2026-12-20')
    expect(native.value).toBe('2026-12-20')
    expect(input.value).toBe('2026-12-20')
    expect(heard).toHaveBeenCalledOnce()
    expect(panel()).toBeNull()
    expect(document.activeElement).toBe(input)
    // The same day again is no change.
    input.click()
    day('2026-12-20').click()
    expect(heard).toHaveBeenCalledOnce()
  })

  it('moves through the grid with the arrow keys, and chooses with Enter', () => {
    const { input, native } = make('<input type="date" value="2026-12-14">')
    key(input, 'ArrowDown')
    expect(document.activeElement).toBe(day('2026-12-14'))
    key(document.activeElement!, 'ArrowUp')
    expect(document.activeElement).toBe(day('2026-12-07'))
    key(document.activeElement!, 'PageDown')
    expect(document.activeElement).toBe(day('2027-01-07'))
    key(document.activeElement!, 'Enter')
    expect(native.value).toBe('2027-01-07')
  })

  it('keeps Escape for itself while the panel is open, and only then', () => {
    const { input, native, panel } = make('<input type="date" value="2026-12-14">')
    expect(key(input, 'Escape').defaultPrevented).toBe(false)
    input.click()
    expect(key(input, 'Escape').defaultPrevented).toBe(true)
    expect(panel()).toBeNull()
    expect(native.value).toBe('2026-12-14')
  })

  it('blocks the days outside min and max, and those of `disabledDate`', () => {
    const { el, input, native } = make('<input type="date" value="2026-12-14" min="2026-12-10" max="2026-12-20">')
    el.disabledDate = (date) => date.getDay() === 0
    input.click()
    for (const iso of ['2026-12-09', '2026-12-21', '2026-12-13']) {
      expect(day(iso).getAttribute('aria-disabled')).toBe('true')
      day(iso).click()
    }
    expect(native.value).toBe('2026-12-14')
    day('2026-12-10').click()
    expect(native.value).toBe('2026-12-10')
  })

  it('reads the month names back that it writes, in its locale', () => {
    const { input, native } = make('<input type="date" value="2026-12-14">', 'format="D MMMM YYYY" locale="vi"')
    expect(input.value).toBe('14 Tháng 12 2026')
    type(input, '16 tháng 1 2026')
    expect(native.value).toBe('2026-01-16')
    type(input, '17 January 2026')
    expect(native.value).toBe('2026-01-16')
  })

  it('keeps the part of the value that the format does not show, at each end', () => {
    const { input, native } = make('<input type="date" value="2024-05-05">', 'format="D MMM"')
    type(input, '6 May')
    expect(native.value).toBe('2024-05-06')
    const range = make('<input type="date" value="2023-05-05"><input type="date" value="2024-05-05">', 'format="D MMM"')
    type(range.input, '6 May')
    type(range.end, '7 May')
    expect([range.native.value, range.last.value]).toEqual(['2023-05-06', '2024-05-07'])
  })

  it('reads typed text on Enter and on leaving the field; what is no date stays with the reason', () => {
    const { input, native } = make('<input type="date" value="2026-12-14">', 'format="DD/MM/YYYY"')
    type(input, '01/02/2027')
    expect(native.value).toBe('2027-02-01')
    type(input, 'soon')
    expect([input.value, input.validationMessage, native.value]).toEqual(['soon', 'Use the format DD/MM/YYYY', '2027-02-01'])
    input.value = ''
    input.dispatchEvent(new Event('blur'))
    expect(native.value).toBe('')
  })

  it.each([
    ['<input type="month" value="2026-03">', '', 'Sep', '2026-09'],
    ['<input type="text" value="2026-Q1">', 'picker="quarter"', 'Q4', '2026-Q4'],
    ['<input type="text" value="2026">', 'picker="year"', '2024', '2024'],
  ])('chooses in %s %s', (markup, tag, name, value) => {
    const { input, native } = make(markup, tag)
    input.click()
    ;[...document.querySelectorAll<HTMLElement>('[role="gridcell"]')].find((cell) => cell.textContent === name)!.click()
    expect(native.value).toBe(value)
  })

  it('writes a week the way a native week input does, from Monday', () => {
    const { input, native } = make('<input type="week" value="2026-W53">')
    input.click()
    expect(day('2026-12-28').getAttribute('aria-selected')).toBe('true')
    // The first Sunday of January is still in the last week of the year before.
    day('2027-01-03').click()
    expect(native.value).toBe('2026-W53')
    type(input, '2026-W01')
    expect(native.value).toBe('2026-W01')
    input.click()
    expect(day('2025-12-29').getAttribute('aria-selected')).toBe('true')
  })

  it('takes a date with a time on OK, and keeps the time while the day changes', () => {
    const { input, native, heard } = make('<input type="datetime-local" value="2026-12-14T08:30">')
    input.click()
    day('2026-12-16').click()
    document.querySelector<HTMLElement>('[data-column="hour"] [data-value="17"]')!.click()
    expect(heard).not.toHaveBeenCalled()
    button('OK').click()
    expect(native.value).toBe('2026-12-16T17:30')
    expect(input.value).toBe('2026-12-16 17:30')
  })

  it('has the columns that `step` and the format ask for', () => {
    const { input, native } = make('<input type="time" value="15:00" step="900">', 'format="h:mm A"')
    expect(input.value).toBe('3:00 PM')
    input.click()
    expect([...document.querySelectorAll<HTMLElement>('[data-column]')].map((column) => column.dataset.column)).toEqual(['hour', 'minute', 'period'])
    expect(document.querySelectorAll('[data-column="minute"] [role="option"]')).toHaveLength(4)
    document.querySelector<HTMLElement>('[data-column="period"] [data-value="AM"]')!.click()
    button('OK').click()
    expect(native.value).toBe('03:00')
    const seconds = make('<input type="time" value="15:00:20" step="1">')
    seconds.input.click()
    expect(document.querySelectorAll('[data-column="second"] [role="option"]')).toHaveLength(60)
  })

  it('chooses a range in two presses, the earlier day first', () => {
    const { input, end, native, last, heard, panel } = make('<input type="date" name="from" value="2026-12-10"><input type="date" name="to" value="2026-12-14">')
    input.click()
    day('2026-12-18').click()
    expect(input.value).toBe('2026-12-18')
    expect(end.value).toBe('')
    expect(heard).not.toHaveBeenCalled()
    day('2026-12-16').click()
    expect([native.value, last.value]).toEqual(['2026-12-16', '2026-12-18'])
    expect(panel()).toBeNull()
    // Only the end.
    end.click()
    day('2026-12-30').click()
    expect([native.value, last.value]).toEqual(['2026-12-16', '2026-12-30'])
  })

  describe('a new range typed over an old one', () => {
    const setup = (kind: string, from: string, to: string) => {
      const made = make(`<input type="${kind}" name="from" value="${from}"><input type="${kind}" name="to" value="${to}">`)
      return { ...made, values: () => [made.native.value, made.last.value] }
    }
    const DATES = ['date', '2030-03-01', '2030-03-31', [['start', '2030-06-01', '2030-06-30'], ['end', '2030-01-01', '2030-01-31']]] as const
    const TIMES = ['time', '08:00', '10:00', [['start', '14:00', '16:00'], ['end', '05:00', '06:00']]] as const

    it.each([
      ['Enter', false, ...DATES], ['Enter', true, ...DATES], ['Tab', false, ...DATES], ['Tab', true, ...DATES],
      ['Enter', false, ...TIMES], ['Enter', true, ...TIMES], ['Tab', false, ...TIMES], ['Tab', true, ...TIMES],
    ] as const)('with %s keeps both ends (panel open: %s, %s)', (name, opened, kind, from, to, orders) => {
      for (const [first, start, last] of orders) {
        const { input, end, values, heard } = setup(kind, from, to)
        const order = first === 'start' ? ([[input, start, end], [end, last, null]] as const) : ([[end, last, input], [input, start, null]] as const)
        for (const [field, text, next] of order) {
          field.focus()
          if (opened) field.click()
          field.value = text
          key(field, name)
          if (next) next.focus()
          else field.blur()
          if (!next) continue
          expect(field.value).toBe(text)
          expect(values()).toEqual([from, to])
          expect(heard).not.toHaveBeenCalled()
        }
        expect(values()).toEqual([start, last])
      }
    })

    it('Escape in the open panel drops the typed end, and so does a value the page sets', () => {
      const { el, input, end, native, last, values } = setup('date', '2030-03-01', '2030-03-31')
      input.focus()
      input.click()
      type(input, '2030-06-01')
      key(input, 'Escape')
      input.blur()
      expect(values()).toEqual(['2030-03-01', '2030-03-31'])
      type(input, '2030-06-01')
      native.value = '2031-01-01'
      last.value = '2031-01-31'
      el.refresh()
      expect([input.value, end.value]).toEqual(['2031-01-01', '2031-01-31'])
      input.focus()
      input.blur()
      expect(values()).toEqual(['2031-01-01', '2031-01-31'])
    })

    it('a typed end time: Enter alone changes nothing and keeps it in its field, leaving swaps', () => {
      const { end, input, values, heard } = setup('time', '08:00', '17:30')
      end.focus()
      type(end, '07:00')
      expect([input.value, end.value]).toEqual(['08:00', '07:00'])
      expect(values()).toEqual(['08:00', '17:30'])
      expect(heard).not.toHaveBeenCalled()
      end.blur()
      expect(values()).toEqual(['07:00', '08:00'])
    })

    it('two times: Escape drops the typed end, leaving commits it in order, and with no old value nothing is swapped', () => {
      for (const read of [true, false]) {
        const drop = setup('time', '08:00', '10:00')
        drop.input.focus()
        drop.input.click()
        drop.input.value = '14:00'
        if (read) key(drop.input, 'Enter')
        key(drop.input, 'Escape')
        drop.input.blur()
        expect([drop.input.value, drop.end.value]).toEqual(['08:00', '10:00'])
        expect(drop.values()).toEqual(['08:00', '10:00'])
      }
      for (const name of ['Enter', 'Tab']) {
        const one = setup('time', '08:00', '10:00')
        one.input.focus()
        one.input.value = '14:00'
        key(one.input, name)
        one.input.blur()
        expect(one.values()).toEqual(['10:00', '14:00'])
        const none = setup('time', '', '')
        none.input.focus()
        none.input.value = '14:00'
        key(none.input, name)
        none.end.focus()
        none.end.value = '16:00'
        key(none.end, name)
        none.end.blur()
        expect(none.values()).toEqual(['14:00', '16:00'])
      }
    })

    it('two typed ends in the wrong order swap, and one typed end is committed when the focus leaves the control', () => {
      const both = setup('date', '2030-03-01', '2030-03-31')
      type(both.input, '2030-06-30')
      type(both.end, '2030-06-01')
      expect(both.values()).toEqual(['2030-06-01', '2030-06-30'])
      for (const opened of [false, true]) {
        const one = setup('date', '2030-03-01', '2030-03-31')
        one.input.focus()
        if (opened) one.input.click()
        type(one.input, '2030-06-01')
        expect(one.values()).toEqual(['2030-03-01', '2030-03-31'])
        if (opened) document.body.dispatchEvent(new Event('pointerdown', { bubbles: true, composed: true }))
        one.input.blur()
        expect(one.values()).toEqual(['2030-03-31', '2030-06-01'])
      }
    })
  })

  it('takes presets from the datalist, for a range as start/end', () => {
    const { input, native, last } = make('<input type="date" list="quick"><input type="date"><datalist id="quick"><option value="2026-12-01/2026-12-07">First week</option></datalist>')
    input.click()
    button('First week').click()
    expect([native.value, last.value]).toEqual(['2026-12-01', '2026-12-07'])
  })

  it('is in the language of the page, with its own texts', () => {
    document.documentElement.lang = 'vi'
    const { input } = make('<input type="date" value="2026-12-14">', `data-ispa-texts='{"ispa.datepicker.today": "Hôm nay"}'`)
    input.click()
    expect(document.querySelector('[data-part="month"]')!.textContent!.toLowerCase()).toContain('tháng')
    expect(document.querySelector('[data-part="month"]')!.hasAttribute('aria-label')).toBe(false)
    expect(document.querySelector('[role="columnheader"]')!.getAttribute('aria-label')).toBe('Thứ Hai')
    button('Hôm nay').click()
    expect(input.value).toBe('2026-12-25')
  })

  it('clears with its button, follows a reset and a value set by a script', async () => {
    const { el, input, native, form } = make('<input type="date" value="2026-12-14">', 'clearable')
    document.querySelector<HTMLElement>('.ispa-picker__clear')!.click()
    expect(native.value).toBe('')
    expect(document.querySelector('.ispa-picker__clear')).toBeNull()
    form.reset()
    await vi.waitFor(() => expect(input.value).toBe('2026-12-14'))
    native.value = '2026-12-31'
    el.refresh()
    expect(input.value).toBe('2026-12-31')
  })

  it('does not open while it is disabled or read-only', async () => {
    const { input, native, panel } = make('<input type="date" value="2026-12-14" readonly>')
    input.click()
    expect(panel()).toBeNull()
    native.readOnly = false
    native.disabled = true
    await vi.waitFor(() => expect(input.disabled).toBe(true))
    key(input, 'ArrowDown')
    expect(panel()).toBeNull()
  })

  it('gives the page its markup back', () => {
    const { el, input } = make('<input type="date" value="2026-12-14">', 'clearable')
    input.click()
    el.remove()
    expect(el.outerHTML).toBe('<ispa-picker class="ispa-picker" clearable=""><span class="ispa-picker__field"><input type="date" value="2026-12-14"><span class="ispa-picker__suffix"><svg class="ispa-picker__icon"></svg></span></span></ispa-picker>')
  })
})
