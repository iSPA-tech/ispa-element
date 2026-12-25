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

  it('reads typed text on Enter and on leaving the field; what is no date goes back', () => {
    const { input, native } = make('<input type="date" value="2026-12-14">', 'format="DD/MM/YYYY"')
    type(input, '01/02/2027')
    expect(native.value).toBe('2027-02-01')
    type(input, 'soon')
    expect(input.value).toBe('01/02/2027')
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
