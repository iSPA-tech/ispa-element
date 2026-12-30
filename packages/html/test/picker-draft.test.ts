import { afterEach, describe, expect, it, vi } from 'vitest'
import { complaint, sequences } from '../../core/test/picker-sequences.ts'
import '../src/index.ts'
import type { IspaPicker } from '../src/picker.ts'

vi.mock('@ispa-tech/element-core', async (original) => ({ ...(await original<typeof import('@ispa-tech/element-core')>()), anchorTo: () => () => {}, focusSoon: (find: () => HTMLElement | null) => find()?.focus() }))

// What a form sends while a picker shows something that is not in its native inputs.
const reasons = vi.fn()
const make = (natives: string, tag = '', form = '') => {
  document.body.innerHTML = `<form ${form}><ispa-picker class="ispa-picker ispa-picker--h-base" ${tag}><span class="ispa-picker__field ispa-picker__field--h-base">${natives}<span class="ispa-picker__suffix"><svg class="ispa-picker__icon"></svg></span></span></ispa-picker><input name="note"><button>Save</button><p>Text</p></form>`
  reasons.mockClear()
  const page = document.querySelector('form')!
  const el = document.querySelector<IspaPicker>('ispa-picker')!
  const sent = vi.fn()
  page.addEventListener('submit', (event) => {
    event.preventDefault()
    sent(...[...new FormData(page).entries()].filter(([name]) => name !== 'note').map(([, value]) => value))
  })
  el.addEventListener('ispa:text-error', (event) => reasons((event as CustomEvent).detail))
  const drawn = [...el.querySelectorAll<HTMLInputElement>('[role="combobox"]')]
  return {
    el, page, sent, drawn,
    natives: [...el.querySelectorAll<HTMLInputElement>('input:not([role])')],
    texts: () => drawn.map((input) => input.value),
    error: () => el.querySelector('[data-part="error"]')?.textContent ?? '',
    save: () => press(page.querySelector<HTMLElement>(':scope > button')!),
  }
}
/** A press as a browser makes it: the pointer goes down, the focus moves, the click comes. */
function press(el: HTMLElement) {
  el.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, composed: true }))
  if (el.matches('button, input')) el.focus()
  else (document.activeElement as HTMLElement).blur()
  el.click()
}
const key = (el: Element, name: string) => el.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }))
const put = (input: HTMLInputElement, text: string) => {
  input.focus()
  input.value = text
  input.dispatchEvent(new Event('input', { bubbles: true }))
}
const day = (iso: string) => document.querySelector<HTMLElement>(`[role="gridcell"][data-date="${iso}"]`)!.click()
const option = (column: string, value: number) => document.querySelector<HTMLElement>(`[data-column="${column}"] [data-value="${value}"]`)!.click()
afterEach(() => void (document.body.innerHTML = ''))

const RANGE = '<input type="datetime-local" name="from" value="2026-12-10T08:00"><input type="datetime-local" name="to" value="2026-12-14T17:00">'
const TIMES = '<input type="time" name="from" value="08:00"><input type="time" name="to" value="17:00">'
const DATE = '<input type="date" name="due" value="2026-12-14">'
const OLD = ['2026-12-10T08:00', '2026-12-14T17:00']
const NEW = ['2026-12-16T08:00', '2026-12-18T17:00']

describe('a choice in the open panel that was not confirmed', () => {
  it('is sent by a press on Save and by requestSubmit', () => {
    for (const way of ['press', 'script']) {
      const f = make(RANGE)
      press(f.drawn[0]!)
      day('2026-12-16')
      day('2026-12-18')
      if (way === 'press') f.save()
      else f.page.requestSubmit()
      expect(f.sent.mock.calls, way).toEqual([NEW])
    }
  })
  it('is sent for one date with a time, a time and a pair of times', () => {
    const date = make('<input type="datetime-local" name="due" value="2026-12-10T08:00">')
    press(date.drawn[0]!)
    day('2026-12-16')
    date.save()
    expect(date.sent.mock.calls).toEqual([['2026-12-16T08:00']])
    const time = make('<input type="time" name="due" value="08:00">')
    press(time.drawn[0]!)
    option('hour', 9)
    time.save()
    expect(time.sent.mock.calls).toEqual([['09:00']])
    const times = make(TIMES)
    press(times.drawn[0]!)
    option('hour', 9)
    times.save()
    expect(times.sent.mock.calls).toEqual([['09:00', '17:00']])
  })
  it('stops the form when it is half a pair, also with novalidate', () => {
    for (const form of ['', 'novalidate']) {
      const f = make(RANGE, '', form)
      press(f.drawn[0]!)
      day('2026-12-16')
      f.save()
      f.page.requestSubmit()
      expect(f.sent).not.toHaveBeenCalled()
      expect([f.texts(), f.error(), f.natives.map((native) => native.value)]).toEqual([['2026-12-16 08:00', ''], 'Enter both dates', OLD])
      expect(f.drawn[1]!.getAttribute('aria-invalid')).toBe('true')
      expect(reasons.mock.calls).toEqual([['Enter both dates']])
      put(f.drawn[1]!, '2026-12-18 17:00')
      f.save()
      expect(f.sent.mock.calls).toEqual([NEW])
      expect(reasons).toHaveBeenLastCalledWith('')
    }
  })
  it('goes with Escape, and does not come back', () => {
    const f = make(RANGE)
    press(f.drawn[0]!)
    day('2026-12-16')
    day('2026-12-18')
    key(f.drawn[0]!, 'Escape')
    f.save()
    press(f.drawn[0]!)
    f.save()
    expect(f.sent.mock.calls).toEqual([OLD, OLD])
  })
  it('is in the native inputs after a press on the empty page, and half a pair stays with the reason', () => {
    const f = make(RANGE)
    press(f.drawn[0]!)
    day('2026-12-16')
    press(document.querySelector('p')!)
    expect([document.querySelector('[role="dialog"]'), f.natives.map((native) => native.value), f.texts(), f.error()]).toEqual([null, OLD, ['2026-12-16 08:00', ''], 'Enter both dates'])
    press(f.drawn[1]!)
    day('2026-12-18')
    press(document.querySelector('p')!)
    expect([f.natives.map((native) => native.value), f.error()]).toEqual([NEW, ''])
  })
  it('is in the native inputs after a press on another field', () => {
    const f = make(RANGE)
    press(f.drawn[0]!)
    day('2026-12-16')
    day('2026-12-18')
    press(document.querySelector<HTMLElement>('[name="note"]')!)
    expect(f.natives.map((native) => native.value)).toEqual(NEW)
  })
  it('of one end alone is taken by OK, as each end is an input of its own', () => {
    const f = make('<input type="time" name="from"><input type="time" name="to">')
    press(f.drawn[1]!)
    option('hour', 9)
    ;[...document.querySelectorAll('button')].find((el) => el.textContent === 'OK')!.click()
    expect(f.natives.map((native) => native.value)).toEqual(['', '09:00'])
  })
})

describe('text that is refused', () => {
  it('stays in the field, stops the form and takes the old value out of it, also with novalidate', () => {
    for (const form of ['', 'novalidate']) {
      const f = make(DATE, '', form)
      put(f.drawn[0]!, '2026-02-30')
      f.save()
      f.page.requestSubmit()
      expect(f.sent).not.toHaveBeenCalled()
      expect([f.texts(), f.error()]).toEqual([['2026-02-30'], 'Use the format YYYY-MM-DD'])
      expect(f.drawn[0]!.getAttribute('aria-describedby')).toBe(f.el.querySelector('[data-part="error"]')!.id)
      // For a script that asks no submit event.
      expect(new FormData(f.page).has('due')).toBe(false)
      expect(f.el.className).toContain('ispa-picker--noted-base')
      put(f.drawn[0]!, '2028-02-29')
      f.page.requestSubmit()
      expect(f.sent.mock.calls).toEqual([['2028-02-29']])
      expect([f.error(), f.drawn[0]!.validationMessage, f.natives[0]!.validationMessage]).toEqual(['', '', ''])
      expect(f.el.className).toContain('ispa-picker--h-base')
    }
  })
  it('is a date that the page blocks, and a week that no year has', () => {
    const f = make(DATE)
    f.el.disabledDate = (date) => date.getDay() === 0
    put(f.drawn[0]!, '2026-12-20')
    f.save()
    expect([f.sent.mock.calls.length, f.error()]).toEqual([0, 'This date is not available'])
    const week = make('<input type="week" name="due" value="2026-W50">')
    put(week.drawn[0]!, '2027-W53')
    week.save()
    expect(week.sent).not.toHaveBeenCalled()
    expect(week.error()).toMatch(/^Use the format \d{4}-W\d\d$/)
    put(week.drawn[0]!, '2027-W52')
    week.save()
    expect(week.sent.mock.calls).toEqual([['2027-W52']])
  })
  it('goes with Escape, a reset, a value of the page and a disabled input', async () => {
    const refused = () => {
      const f = make(DATE)
      put(f.drawn[0]!, 'soon')
      key(f.drawn[0]!, 'Enter')
      expect(f.error()).toBe('Use the format YYYY-MM-DD')
      return f
    }
    const back = (f: ReturnType<typeof make>, value: string) => {
      expect([f.texts(), f.error(), f.drawn[0]!.validationMessage]).toEqual([[value], '', ''])
      expect(reasons).toHaveBeenLastCalledWith('')
    }
    const escape = refused()
    key(escape.drawn[0]!, 'Escape')
    back(escape, '2026-12-14')
    const reset = refused()
    reset.page.reset()
    await new Promise((done) => setTimeout(done))
    back(reset, '2026-12-14')
    const page = refused()
    page.natives[0]!.value = '2027-01-01'
    page.el.refresh()
    back(page, '2027-01-01')
    const disabled = refused()
    disabled.natives[0]!.disabled = true
    await Promise.resolve()
    back(disabled, '2026-12-14')
    expect(disabled.natives[0]!.name).toBe('due')
  })
  it('gives the name back and says that it is over when the tag leaves the page', () => {
    const f = make(DATE)
    put(f.drawn[0]!, 'soon')
    key(f.drawn[0]!, 'Enter')
    f.el.remove()
    expect([f.natives[0]!.name, f.natives[0]!.validationMessage]).toEqual(['due', ''])
    expect(reasons).toHaveBeenLastCalledWith('')
    f.page.requestSubmit()
    expect(f.sent).toHaveBeenCalledTimes(1)
  })
  it('in a refused pair of times stops the form until it is in order', () => {
    const f = make(TIMES, 'auto-swap="false"')
    put(f.drawn[0]!, '18:00')
    f.save()
    f.page.requestSubmit()
    expect(f.sent).not.toHaveBeenCalled()
    expect(f.error()).toBe('The end is before the start')
    put(f.drawn[1]!, '19:00')
    f.save()
    expect(f.sent.mock.calls).toEqual([['18:00', '19:00']])
  })
  it('does not take a value that a script wrote for typed text', () => {
    const f = make(DATE)
    f.natives[0]!.value = '2027-01-01'
    f.page.requestSubmit()
    expect(f.sent.mock.calls).toEqual([['2027-01-01']])
  })
  it('is said once in an ispa-form, by the picker', () => {
    document.body.innerHTML = `<ispa-form><form><div class="ispa-form-item"><ispa-picker class="ispa-picker"><span class="ispa-picker__field">${DATE}</span></ispa-picker><div class="ispa-form-item__help ispa-form-item__help--default">A hint</div></div></form></ispa-form>`
    const input = document.querySelector<HTMLInputElement>('[role="combobox"]')!
    put(input, 'soon')
    key(input, 'Enter')
    expect(document.querySelector('form')!.checkValidity()).toBe(false)
    expect(document.querySelector('.ispa-form-item__help')!.textContent).toBe('A hint')
    expect(document.querySelector('[data-part="error"]')!.textContent).toBe('Use the format YYYY-MM-DD')
  })
})

describe('what is shown is what is sent', () => {
  it.each([
    ['range', '<input type="datetime-local" name="from" value="2026-12-10T10:00"><input type="datetime-local" name="to" value="2026-12-10T12:00">', '', '2026-12-10 '],
    ['times with auto-swap', '<input type="time" name="from" value="10:00"><input type="time" name="to" value="12:00">', 'auto-swap', ''],
  ])('%s: any order of typing, Enter and choices', (_, natives, tag, prefix) => {
    const wrong: string[] = []
    for (const steps of sequences(300)) {
      const f = make(natives, tag)
      for (const step of steps) {
        if (step.do === 'type') {
          put(f.drawn[step.end]!, prefix + step.time)
          if (step.enter) key(f.drawn[step.end]!, 'Enter')
        } else if (step.do === 'hour') document.querySelector('[role="dialog"]') && option('hour', step.hour)
        else if (step.do === 'field') press(f.drawn[step.end]!)
        else if (step.do === 'page') press(document.querySelector('p')!)
        else key(document.activeElement!, 'Escape')
      }
      const before = f.texts()
      f.save()
      const says = complaint({ before, after: f.texts(), sent: f.sent.mock.calls.map((pair) => pair.map((text: string) => text.replace('T', ' '))), error: f.error() })
      if (says) wrong.push(`${JSON.stringify(steps)} ${says}`)
    }
    expect(wrong).toEqual([])
  }, 60000)
  it('a day outside min and max is refused, chosen or typed, also with novalidate and for a quarter', () => {
    const date = make('<input type="datetime-local" name="due" max="2026-12-01T12:00">', '', 'novalidate')
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 12, 12) })
    press(date.drawn[0]!)
    option('hour', 9)
    vi.useRealTimers()
    date.save()
    expect([date.sent.mock.calls, date.error()]).toEqual([[], 'This date is not available'])
    put(date.drawn[0]!, '2026-12-01 13:00')
    date.save()
    expect(date.sent).not.toHaveBeenCalled()
    put(date.drawn[0]!, '2026-12-01 11:00')
    date.save()
    expect(date.sent.mock.calls).toEqual([['2026-12-01T11:00']])
    const quarter = make('<input type="text" name="q" value="2026-Q1" max="2026-Q2">', 'picker="quarter"')
    put(quarter.drawn[0]!, '2027-Q4')
    quarter.save()
    expect(quarter.sent).not.toHaveBeenCalled()
  })
  it('an end that the page fixed is not swapped, cleared by a new start, or filled by the next press', () => {
    const fixed = make(RANGE.replace('name="from"', 'name="from" disabled'))
    put(fixed.drawn[1]!, '2026-12-05 09:00')
    fixed.save()
    expect([fixed.sent.mock.calls, fixed.texts(), fixed.error()]).toEqual([[], ['2026-12-10 08:00', '2026-12-05 09:00'], 'The end is before the start'])
    const start = make(RANGE.replace('name="to"', 'name="to" readonly'))
    press(start.drawn[0]!)
    day('2026-12-11')
    day('2026-12-12')
    start.save()
    expect(start.sent.mock.calls).toEqual([['2026-12-12T08:00', '2026-12-14T17:00']])
  })
})
