import { afterEach, describe, expect, it, vi } from 'vitest'
import { awaitsOtherEnd, createPickerDraft, formatDate, holdSubmit, onPressOutside, readPickerText, secondOfDay, type PickerDraftOptions, type PickerPair } from '../src/index.ts'

afterEach(() => (document.body.innerHTML = ''))

const text = (_: string, fallback: string) => fallback
const DAY = 'YYYY-MM-DD'
const at = (value: string) => new Date(value.length === 10 ? `${value}T00:00:00` : value)

describe('readPickerText', () => {
  const read = (raw: string, format: string, more: Partial<Parameters<typeof readPickerText>[1]> = {}) => {
    const answer = readPickerText(raw, { format, current: at('2026-12-14T17:45:30'), locale: 'en-US', text, ...more })
    return typeof answer === 'string' ? answer : formatDate(answer, 'YYYY-MM-DD HH:mm:ss')
  }
  it('takes a day that exists and names the format for one that does not', () => {
    expect(read('2028-02-29', DAY)).toBe('2028-02-29 00:00:00')
    for (const raw of ['2027-02-29', '2100-02-29', '2026-04-31', '2026-13-01', '2026-00-10', '14/12/2026', 'soon', '']) expect(read(raw, DAY), raw).toBe('Use the format YYYY-MM-DD')
  })
  it('keeps what the format does not show: the year, or the day of a time', () => {
    expect(read('6 May', 'D MMM')).toBe('2026-05-06 00:00:00')
    expect(read('08:15', 'HH:mm', { kind: 'timepicker' })).toBe('2026-12-14 08:15:00')
  })
  it('reads midnight and noon, and refuses times that no clock shows', () => {
    const time = (raw: string, format: string) => read(raw, format, { kind: 'timepicker' })
    expect(time('00:00', 'HH:mm')).toBe('2026-12-14 00:00:00')
    expect(time('12:00 AM', 'hh:mm A')).toBe('2026-12-14 00:00:00')
    expect(time('12:00 PM', 'hh:mm A')).toBe('2026-12-14 12:00:00')
    for (const raw of ['24:00', '10:60', '10']) expect(time(raw, 'HH:mm'), raw).toBe('Use the format HH:mm')
    // Two halves of the day in one text.
    expect(time('10:00 PM', 'HH:mm A')).toBe('Use the format HH:mm A')
    expect(time('22:00 PM', 'HH:mm A')).toBe('2026-12-14 22:00:00')
  })
  it('shows an example for a format with a month name, in the locale, and sends to the calendar for a week', () => {
    expect(read('soon', 'D MMM YYYY')).toBe(`Use the format ${formatDate(new Date(), 'D MMM YYYY')}`)
    expect(read('soon', 'D MMMM YYYY', { locale: 'vi-VN' })).toBe(`Use the format ${formatDate(new Date(), 'D MMMM YYYY', 'vi-VN')}`)
    expect(read('1 tháng 2 2027', 'D MMMM YYYY', { locale: 'vi-VN' })).toBe('2027-02-01 00:00:00')
    expect(read('2026-W03', 'GGGG-[W]WW')).toBe('Choose it in the calendar')
  })
  describe('with other formats to type', () => {
    const more = { inputFormats: ['D/M/YYYY', 'D-M-YYYY', 'YYYYMMDD', 'D MMM YYYY'] }
    const shown = 'DD MMM YYYY'
    it('reads each of them, and the one of the field first', () => {
      for (const raw of ['31 Dec 2026', '31/12/2026', ' 31-12-2026 ', '20261231', '31 dec 2026']) expect(read(raw, shown, more), raw).toBe('2026-12-31 00:00:00')
      expect(read('01/02/2027', shown, more)).toBe('2027-02-01 00:00:00')
      expect(read('29/2/2028', shown, more)).toBe('2028-02-29 00:00:00')
      // Without the option nothing changes.
      expect(read('31/12/2026', shown)).toBe(`Use the format ${formatDate(new Date(), shown)}`)
    })
    it('refuses a day that does not exist, half a text, and what no format has, and names the format of the field', () => {
      for (const raw of ['29/2/2027', '31/4/2027', '12/31/2026', '31/12', '31/12/26', '3112', 'soon']) expect(read(raw, shown, more), raw).toBe(`Use the format ${formatDate(new Date(), shown)}`)
    })
    it('never guesses between two of them that read two dates', () => {
      const both = { inputFormats: ['D/M/YYYY', 'M/D/YYYY'] }
      expect(read('01/02/2027', DAY, both)).toBe('Use the format YYYY-MM-DD')
      expect(read('31/12/2026', DAY, both)).toBe('2026-12-31 00:00:00')
      expect(read('12/31/2026', DAY, both)).toBe('2026-12-31 00:00:00')
      expect(read('02/02/2027', DAY, both)).toBe('2027-02-02 00:00:00')
      // The field shows day first: the same writing means the same day.
      expect(read('01/02/2027', 'DD/MM/YYYY', { inputFormats: ['MM/DD/YYYY'] })).toBe('2027-02-01 00:00:00')
    })
    it('keeps the time of the value for a day alone, and asks the page about the date', () => {
      const time = 'YYYY-MM-DD HH:mm'
      expect(read('31/12/2026', time, more)).toBe('2026-12-31 17:45:30')
      expect(read('31/12/2026', time, { ...more, current: null })).toBe('2026-12-31 00:00:00')
      expect(read('31/12/2026 08:05', time, { inputFormats: ['D/M/YYYY H:mm'] })).toBe('2026-12-31 08:05:00')
      expect(read('31/12/2026', DAY, { ...more, blocked: (date) => date.getMonth() === 11 })).toBe('This date is not available')
    })
  })
  it('refuses a blocked date', () => expect(read('2026-12-20', DAY, { blocked: (date) => date.getDay() === 0 })).toBe('This date is not available'))

  it('takes a day that starts at 01:00, because the clocks change at midnight', () => {
    // TZ=Asia/Beirut, Africa/Cairo, America/Santiago and America/Asuncion each lose the first hour of one of these days.
    for (const day of ['2026-03-29', '2026-04-24', '2026-09-06', '2026-10-04']) {
      expect(read(day.split('-').reverse().join('/'), 'DD/MM/YYYY').slice(0, 10)).toBe(day)
      expect(read(`${day} 12:00`, 'YYYY-MM-DD HH:mm')).toBe(`${day} 12:00:00`)
    }
  })
  // Run once more with TZ=Europe/Berlin and TZ=America/New_York: the clocks go forward on one of these nights.
  it('refuses a time that the clocks skip, and takes every other one as it is written', () => {
    let skipped = 0
    for (const day of ['2026-03-08', '2026-03-29', '2026-10-25', '2026-11-01', '2026-06-01'])
      for (let hour = 0; hour < 24; hour++) {
        const raw = `${day} ${String(hour).padStart(2, '0')}:30`
        const answer = read(raw, 'YYYY-MM-DD HH:mm')
        if (answer === 'This date is not available') skipped++
        else expect(answer).toBe(`${raw}:00`)
      }
    expect(skipped).toBe({ 'Europe/Berlin': 1, 'America/New_York': 1, 'Asia/Ho_Chi_Minh': 0, UTC: 0 }[Intl.DateTimeFormat().resolvedOptions().timeZone] ?? skipped)
  })
})

function draftOf(old: [string | null, string | null], more: Partial<PickerDraftOptions> = {}) {
  let value = old.map((v) => v && at(v)) as PickerPair
  let open = false
  const commit = vi.fn((pair: PickerPair) => void (value = pair))
  const draft = createPickerDraft({
    count: 2,
    isOpen: () => open,
    value: () => value,
    show: (date) => (date ? formatDate(date, DAY) : ''),
    read: (raw) => readPickerText(raw, { format: DAY, current: null, locale: 'en-US', text }),
    incomplete: () => 'both',
    allowClear: () => true,
    order: ([from, to]) => (from && to && from > to ? [to, from] : [from, to]),
    awaits: (pair, end) => awaitsOtherEnd(pair, value, end),
    commit,
    changed: () => {},
    ...more,
  })
  return {
    ...draft, commit,
    page: (next: [string | null, string | null]) => (value = next.map((v) => v && at(v)) as PickerPair),
    value: () => value.map((date) => date && formatDate(date, DAY)),
    texts: () => [draft.text(0), draft.text(1)],
    open: () => {
      open = true
      draft.open()
    },
    close: () => (open = false),
    choose: (end: 0 | 1, date: string) => draft.take(end, (pair) => (end ? [pair[0], at(date)] : [at(date), pair[0] ? null : pair[1]])),
  }
}
const OLD: [string, string] = ['2026-12-10', '2026-12-14']

describe('createPickerDraft', () => {
  it('a form gets the whole pair of the open panel, once', () => {
    const d = draftOf(OLD)
    d.open()
    d.choose(0, '2026-12-16')
    d.choose(1, '2026-12-18')
    expect(d.commit).not.toHaveBeenCalled()
    d.submit()
    d.submit()
    expect(d.commit).toHaveBeenCalledTimes(1)
    expect(d.value()).toEqual(['2026-12-16', '2026-12-18'])
  })
  it('half a pair waits in its fields with a reason, and never falls back', () => {
    const d = draftOf(OLD)
    d.open()
    d.choose(0, '2026-12-16')
    d.submit()
    d.close()
    expect([d.texts(), d.problems(), d.value()]).toEqual([['2026-12-16', ''], ['', 'both'], OLD])
    d.submit()
    expect(d.message()).toBe('both')
    d.input(1, '2026-12-17')
    d.submit()
    expect([d.message(), d.value()]).toEqual(['', ['2026-12-16', '2026-12-17']])
  })
  it('a blocked day is refused by OK, by Enter in the other field and by a submit alike', () => {
    for (const way of ['confirm', 'enter', 'submit']) {
      const d = draftOf([null, null], { blocked: (date) => (formatDate(date, DAY) === '2026-12-12' ? 'blocked' : '') })
      d.open()
      d.choose(0, '2026-12-12')
      d.input(1, '2026-12-20')
      if (way === 'confirm') expect(d.confirm()).toBeNull()
      else if (way === 'enter') d.read(1)
      else d.submit()
      expect([d.commit.mock.calls.length, d.problems(), d.texts()], way).toEqual([0, ['blocked', ''], ['2026-12-12', '2026-12-20']])
    }
  })
  it('an end that the page fixed keeps its value when a new start is chosen', () => {
    const d = draftOf(['2026-12-10', '2026-12-14'], { closed: (end) => end === 1 })
    d.open()
    expect(d.chooseDay(0, at('2026-12-11'))).toBe(-1)
    d.submit()
    expect(d.value()).toEqual(['2026-12-11', '2026-12-14'])
  })
  it('refused text stays until it is typed anew, and the choice for the other end does not revive its old value', () => {
    const d = draftOf(OLD)
    d.input(0, 'soon')
    d.read(0)
    expect(d.problems()[0]).toBe('Use the format YYYY-MM-DD')
    d.open()
    d.choose(1, '2026-12-20')
    expect([d.confirm(), d.texts()]).toEqual([null, ['soon', '2026-12-20']])
    d.submit()
    expect(d.commit).not.toHaveBeenCalled()
    d.input(0, '2026-12-19')
    expect(d.message()).toBe('')
    d.submit()
    expect(d.value()).toEqual(['2026-12-19', '2026-12-20'])
  })
  it('text typed after a choice for one date counts, also when it is refused', () => {
    const d = draftOf(['2026-12-10', null], { count: 1 })
    d.open()
    d.take(0, () => [at('2026-12-16'), null])
    d.input(0, 'soon')
    d.submit()
    expect([d.commit.mock.calls.length, d.text(0), d.message()]).toEqual([0, 'soon', 'Use the format YYYY-MM-DD'])
  })
  it('a new value of the page takes the place of a draft, but not of a choice in the open panel', () => {
    const d = draftOf(OLD)
    d.input(0, 'soon')
    d.read(0)
    d.page(['2027-01-01', '2027-01-02'])
    expect([d.texts(), d.message()]).toEqual([['2027-01-01', '2027-01-02'], ''])
    d.open()
    d.choose(0, '2027-02-01')
    d.page(OLD)
    expect(d.pending().map((date) => date && formatDate(date, DAY))).toEqual(['2027-02-01', null])
  })
  it('an open-ended pair takes one end that is typed and refuses half a choice', () => {
    const d = draftOf([null, null], { openEnded: true })
    d.input(0, '2026-12-16')
    d.submit()
    expect(d.value()).toEqual(['2026-12-16', null])
    d.page([null, null])
    d.open()
    d.choose(0, '2026-12-17')
    d.submit()
    expect([d.message(), d.value()]).toEqual(['both', [null, null]])
  })
  it('an end that the page disabled is not missed', () => {
    const d = draftOf(['2026-12-10', null], { closed: (end) => end === 1 })
    d.input(0, '2026-12-11')
    d.submit()
    expect(d.value()).toEqual(['2026-12-11', null])
  })
  it('emptying both fields clears; without allowClear the value comes back', () => {
    for (const allowed of [true, false]) {
      const d = draftOf(OLD, { allowClear: () => allowed })
      d.input(0, '')
      d.input(1, '')
      d.submit()
      expect([d.value(), d.texts()]).toEqual(allowed ? [[null, null], ['', '']] : [OLD, OLD])
    }
  })
  it('a pair that is refused as a whole stays, also after midnight is typed as the end', () => {
    const show = (date: Date | null) => (date ? formatDate(date, 'HH:mm') : '')
    const times = (overnight: boolean) =>
      draftOf(['2026-12-14T08:00', '2026-12-14T17:00'], {
        show, order: undefined, awaits: undefined,
        read: (raw) => readPickerText(raw, { format: 'HH:mm', kind: 'timepicker', current: at('2026-12-14'), locale: 'en-US', text }),
        backwards: ([from, to]) => (!overnight && from && to && secondOfDay(from) > secondOfDay(to) ? 'order' : ''),
      })
    const refused = times(false)
    refused.input(1, '00:00')
    refused.submit()
    expect([refused.commit.mock.calls.length, refused.problems(), refused.texts()]).toEqual([0, ['', 'order'], ['08:00', '00:00']])
    const overnight = times(true)
    overnight.input(1, '00:00')
    overnight.submit()
    expect([overnight.commit.mock.calls.length, overnight.message(), overnight.texts()]).toEqual([1, '', ['08:00', '00:00']])
  })
})

it('onPressOutside: a mouse acts at once, a finger when it is lifted, and a scroll or the own label never', () => {
  document.body.innerHTML = '<label id="own" for="f">Due</label><span id="picker"><input id="f" aria-expanded="true"></span><p>Text</p>'
  const act = vi.fn()
  const stop = onPressOutside((event) => document.getElementById('picker')!.contains(event.target as Node), act)
  const send = (selector: string, type: string, pointerType: string, pointerId = 1) =>
    document.querySelector(selector)!.dispatchEvent(Object.assign(new Event(type, { bubbles: true, composed: true }), { pointerType, pointerId }))
  send('#f', 'pointerdown', 'mouse')
  send('#own', 'pointerdown', 'mouse')
  expect(act).toHaveBeenCalledTimes(0)
  send('p', 'pointerdown', 'mouse')
  expect(act).toHaveBeenCalledTimes(1)
  send('p', 'pointerdown', 'touch')
  send('p', 'pointercancel', 'touch')
  send('p', 'pointerup', 'touch')
  expect(act).toHaveBeenCalledTimes(1)
  send('p', 'pointerdown', 'touch')
  send('p', 'pointerup', 'touch', 2)
  expect(act).toHaveBeenCalledTimes(1)
  send('p', 'pointerup', 'touch')
  expect(act).toHaveBeenCalledTimes(2)
  stop()
  send('p', 'pointerdown', 'mouse')
  expect(act).toHaveBeenCalledTimes(2)
})

// A browser ignores `requestSubmit()` in a microtask of the press, because the first submit event is not over yet. jsdom does not, and a script that clicks has no such microtask.
it('holdSubmit: a submit whose event is not over is made again from a task of its own, once', async () => {
  document.body.innerHTML = '<form><input><button>Save</button></form>'
  const form = document.querySelector('form')!
  form.addEventListener('submit', (event) => Object.defineProperty(event, 'eventPhase', { value: 2 }), true)
  form.addEventListener('submit', (event) => event.preventDefault())
  holdSubmit(form, { message: () => '', typing: () => true, settle: () => {}, focus: () => true, report: () => {}, rendered: () => Promise.resolve() })
  const again = vi.spyOn(form, 'requestSubmit')
  form.querySelector('button')!.click()
  for (let i = 0; i < 10; i++) await Promise.resolve()
  expect(again).not.toHaveBeenCalled()
  await new Promise((done) => setTimeout(done, 5))
  expect(again).toHaveBeenCalledTimes(1)
})

it('holdSubmit: a value that never comes does not lock the form', async () => {
  document.body.innerHTML = '<form><input><button>Save</button></form>'
  const form = document.querySelector('form')!
  const sent = vi.fn((event: Event) => event.preventDefault())
  form.addEventListener('submit', sent)
  let typing = true
  holdSubmit(form, { message: () => '', typing: () => typing, settle: () => {}, focus: () => true, report: () => {}, rendered: () => Promise.reject(new Error('gone')) })
  form.requestSubmit()
  await new Promise((done) => setTimeout(done))
  expect(sent).not.toHaveBeenCalled()
  typing = false
  form.requestSubmit()
  expect(sent).toHaveBeenCalledTimes(1)
})

it('holdSubmit: a throw of the page stops one submit and not the next, and formnovalidate passes a refused text', () => {
  document.body.innerHTML = '<form><input><button>Save</button><button formnovalidate>Draft</button></form>'
  const form = document.querySelector('form')!
  const sent = vi.fn((event: Event) => event.preventDefault())
  form.addEventListener('submit', sent)
  let broken = true
  let message = ''
  const leave = holdSubmit(form, {
    message: () => message,
    typing: () => true,
    settle: () => {
      if (broken) throw new Error('disabledDate')
    },
    focus: () => true,
    report: () => {},
  })
  const quiet = (event: ErrorEvent) => event.preventDefault()
  window.addEventListener('error', quiet)
  form.requestSubmit()
  window.removeEventListener('error', quiet)
  expect(sent).not.toHaveBeenCalled()
  broken = false
  form.requestSubmit()
  expect(sent).toHaveBeenCalledTimes(1)
  message = 'refused'
  form.requestSubmit()
  expect(sent).toHaveBeenCalledTimes(1)
  form.requestSubmit(form.querySelector<HTMLElement>('[formnovalidate]'))
  expect(sent).toHaveBeenCalledTimes(2)
  leave()
  form.requestSubmit()
  expect(sent).toHaveBeenCalledTimes(3)
})

it('holdSubmit: the submit waits for every control that has no answer yet', async () => {
  const form = document.body.appendChild(document.createElement('form'))
  const submitted = vi.fn((event: Event) => event.preventDefault())
  form.addEventListener('submit', submitted)
  const answer: Array<() => void> = []
  const leave = [0, 1].map((i) => {
    let typing = true
    return holdSubmit(form, { message: () => '', typing: () => typing, settle: () => void (typing = false), focus: () => true, report: () => {}, rendered: () => new Promise<void>((done) => (answer[i] = done)) })
  })
  form.requestSubmit()
  answer[0]!()
  await new Promise((done) => setTimeout(done, 10))
  expect(submitted).not.toHaveBeenCalled()
  answer[1]!()
  await new Promise((done) => setTimeout(done, 10))
  expect(submitted).toHaveBeenCalledTimes(1)
  leave.forEach((stop) => stop())
  form.remove()
})
