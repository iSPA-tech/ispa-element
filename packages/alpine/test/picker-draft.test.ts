import Alpine from 'alpinejs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { complaint, sequences } from '../../core/test/picker-sequences.ts'
import { ispaDatePicker } from '../src/date-picker.ts'
import { ispaTimePicker } from '../src/time-picker.ts'
import { flush, mount } from './alpine.ts'

// What a form sends while a picker shows something that is not in its hidden inputs.
Alpine.data('ispaDatePicker', ispaDatePicker)
Alpine.data('ispaTimePicker', ispaTimePicker)
afterEach(() => void (document.body.innerHTML = ''))

const ERROR = '<span id="e1" class="off" data-part="error" aria-live="polite" data-label-invalid="Nhập theo định dạng {format}" data-label-blocked="Không chọn được ngày này" data-label-incomplete="Nhập đủ" data-label-order="Sai thứ tự" data-cls-on="on" data-cls-off="off"></span>'
const reasons = vi.fn()
const sent = vi.fn()

/** The markup that the Blade views render, small enough to read. */
async function make(kind: 'Date' | 'Time', config: Record<string, unknown>, { form = '', root = '', texts }: { form?: string; root?: string; texts?: string[] } = {}) {
  const pair = Array.isArray(config.value) || config.range === true
  const values = texts ?? [config.value ?? ''].flat()
  const inputs = pair
    ? `<input data-part="start" type="text" name="at[0]" value="${values[0] ?? ''}"><input data-part="end" type="text" name="at[1]" value="${values[1] ?? ''}">`
    : `<input data-part="input" type="text" name="at" value="${values[0]}">`
  const json = JSON.stringify({ range: pair, ...config })
  const host = await mount(`<form ${form}><span id="root" ${root} x-modelable="model" x-data='ispa${kind}Picker(${json})'><span data-part="field">${inputs}<button data-part="clear" type="button" hidden></button></span>${ERROR}
    <div id="p1" data-part="panel" role="dialog" hidden><div role="grid" data-part="grid"></div><div data-part="time"></div><button type="button" data-part="ok">OK</button></div></span>
    <input id="note"><button>Save</button><p>Text</p></form>`)
  const page = host.querySelector('form')!
  sent.mockReset()
  reasons.mockReset()
  page.addEventListener('submit', (event) => {
    event.preventDefault()
    sent(...new FormData(page).values())
  })
  page.addEventListener('text-error', (event) => reasons((event as CustomEvent).detail))
  const drawn = [...host.querySelectorAll<HTMLInputElement>('[role="combobox"]')]
  return {
    host, page, drawn,
    texts: () => drawn.map((input) => input.value),
    error: () => host.querySelector('[data-part="error"]')!.textContent,
    save: () => press(host.querySelector<HTMLElement>('form > button')!),
    async requestSubmit() {
      page.requestSubmit()
      await flush()
    },
  }
}
/** A press as a browser makes it: the pointer goes down, the focus moves, the click comes. */
async function press(el: HTMLElement) {
  el.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, composed: true }))
  if (el.matches('button, input')) el.focus()
  else (document.activeElement as HTMLElement).blur()
  await flush()
  el.click()
  await flush()
}
const key = (el: Element, name: string) => el.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }))
const put = (input: HTMLInputElement, text: string) => {
  input.focus()
  input.value = text
  input.dispatchEvent(new Event('input', { bubbles: true }))
}
const day = (iso: string) => document.querySelector<HTMLElement>(`[role="gridcell"][data-date="${iso}"]`)!.click()
const hour = (value: number) => document.querySelector<HTMLElement>(`[data-column="hour"] [data-value="${value}"]`)!.click()

const OLD = ['2026-12-10 08:00', '2026-12-14 17:00']
const NEW = ['2026-12-16 08:00', '2026-12-18 17:00']
const RANGE = { value: OLD, time: { format: 'HH:mm' } }
const TIMES = { value: ['08:00', '17:00'], format: 'HH:mm', valueFormat: 'HH:mm' }

describe('a choice in the open panel that was not confirmed', () => {
  it.each(['press', 'script'])('is sent by a %s', async (way) => {
    const f = await make('Date', RANGE)
    await press(f.drawn[0]!)
    day('2026-12-16')
    day('2026-12-18')
    if (way === 'press') await f.save()
    else await f.requestSubmit()
    expect(sent.mock.calls).toEqual([NEW])
  })
  it('is sent for one date with a time, a time and a pair of times', async () => {
    const date = await make('Date', { value: OLD[0], time: { format: 'HH:mm' } })
    await press(date.drawn[0]!)
    day('2026-12-16')
    await date.save()
    expect(sent.mock.calls).toEqual([['2026-12-16 08:00']])
    date.host.remove()
    const time = await make('Time', { value: '08:00', format: 'HH:mm', valueFormat: 'HH:mm' })
    await press(time.drawn[0]!)
    hour(9)
    await time.save()
    expect(sent.mock.calls).toEqual([['09:00']])
    time.host.remove()
    const times = await make('Time', TIMES)
    await press(times.drawn[0]!)
    hour(9)
    await times.save()
    expect(sent.mock.calls).toEqual([['09:00', '17:00']])
  })
  it.each(['', 'novalidate'])('stops the form when it is half a pair, form %s', async (form) => {
    const f = await make('Date', RANGE, { form })
    await press(f.drawn[0]!)
    day('2026-12-16')
    await f.save()
    await f.requestSubmit()
    expect(sent).not.toHaveBeenCalled()
    expect([f.texts(), f.error()]).toEqual([['2026-12-16 08:00', ''], 'Nhập đủ'])
    expect([...new FormData(f.page)]).toEqual([])
    expect(reasons.mock.calls).toEqual([['Nhập đủ']])
    put(f.drawn[1]!, '2026-12-18 17:00')
    await f.save()
    expect(sent.mock.calls).toEqual([NEW])
    expect(reasons).toHaveBeenLastCalledWith('')
  })
  it('goes with Escape and does not come back', async () => {
    const f = await make('Date', RANGE)
    await press(f.drawn[0]!)
    day('2026-12-16')
    day('2026-12-18')
    key(f.drawn[0]!, 'Escape')
    await f.save()
    await press(f.drawn[0]!)
    await f.save()
    expect(sent.mock.calls).toEqual([OLD, OLD])
  })
  it('is the value after a press on the empty page, and half a pair stays with the reason', async () => {
    const f = await make('Date', RANGE)
    await press(f.drawn[0]!)
    day('2026-12-16')
    await press(document.querySelector('p')!)
    expect([document.getElementById('p1')!.hidden, f.texts(), f.error()]).toEqual([true, ['2026-12-16 08:00', ''], 'Nhập đủ'])
    await press(f.drawn[1]!)
    day('2026-12-18')
    await press(document.querySelector('p')!)
    await f.requestSubmit()
    expect([sent.mock.calls, f.error()]).toEqual([[NEW], ''])
  })
})

describe('text that is refused', () => {
  it.each(['', 'novalidate'])('stays in the field with the reason and out of the form, form %s', async (form) => {
    const f = await make('Date', { value: '2026-12-14', format: 'DD/MM/YYYY', disabledDates: ['2026-12-25'] }, { form, texts: ['14/12/2026'] })
    put(f.drawn[0]!, '30/02/2026')
    await f.save()
    await f.requestSubmit()
    expect(sent).not.toHaveBeenCalled()
    const line = document.getElementById('e1')!
    expect([f.texts()[0], line.textContent, line.className]).toEqual(['30/02/2026', 'Nhập theo định dạng DD/MM/YYYY', 'on'])
    expect([f.drawn[0]!.getAttribute('aria-invalid'), f.drawn[0]!.getAttribute('aria-describedby')]).toEqual(['true', 'e1'])
    expect(document.getElementById('root')!.hasAttribute('data-noted')).toBe(true)
    expect(new FormData(f.page).has('at')).toBe(false)
    put(f.drawn[0]!, '25/12/2026')
    await f.save()
    expect([sent.mock.calls.length, line.textContent]).toEqual([0, 'Không chọn được ngày này'])
    put(f.drawn[0]!, '29/02/2028')
    await f.requestSubmit()
    expect(sent.mock.calls).toEqual([['2028-02-29']])
    expect([line.textContent, line.className, f.drawn[0]!.hasAttribute('aria-invalid'), f.drawn[0]!.hasAttribute('aria-describedby')]).toEqual(['', 'off', false, false])
    expect(document.getElementById('root')!.hasAttribute('data-noted')).toBe(false)
  })
  it('goes with Escape, a value of the page and a reset, which also brings the first value back', async () => {
    const f = await make('Date', { value: '2026-12-14' })
    const refuse = () => {
      put(f.drawn[0]!, 'soon')
      key(f.drawn[0]!, 'Enter')
      expect(f.drawn[0]!.validationMessage).toBe('Nhập theo định dạng YYYY-MM-DD')
    }
    refuse()
    key(f.drawn[0]!, 'Escape')
    expect([f.texts()[0], f.error()]).toEqual(['2026-12-14', ''])
    refuse()
    ;(Alpine.$data(document.getElementById('root')!) as { model: string }).model = '2027-01-01'
    await flush()
    expect([f.texts()[0], f.error()]).toEqual(['2027-01-01', ''])
    refuse()
    f.page.reset()
    await flush()
    expect([f.texts()[0], f.error()]).toEqual(['2026-12-14', ''])
    await f.requestSubmit()
    expect(sent.mock.calls).toEqual([['2026-12-14']])
  })
  it('that the server wrote back is refused too, and is not emptied', async () => {
    for (const kind of ['Date', 'Time'] as const) {
      const f = await make(kind, { value: null }, { texts: ['soon'] })
      expect([f.texts(), f.error()]).toEqual([['soon'], ''])
      await f.requestSubmit()
      expect(sent).not.toHaveBeenCalled()
      expect(f.error()).toMatch(/^Nhập theo định dạng/)
      f.host.remove()
    }
  })
  it('does not hold a form when the picker is in a disabled fieldset', async () => {
    const f = await make('Date', { value: '2026-12-14' })
    put(f.drawn[0]!, 'soon')
    const set = document.createElement('fieldset')
    set.disabled = true
    document.getElementById('root')!.before(set)
    Alpine.mutateDom(() => set.append(document.getElementById('root')!))
    await f.requestSubmit()
    expect(sent.mock.calls).toEqual([[]])
  })
  it('in a refused pair of times stops the form, a pair of the page does not', async () => {
    const f = await make('Time', { ...TIMES, autoSwap: false })
    put(f.drawn[0]!, '18:00')
    await f.save()
    await f.requestSubmit()
    expect(sent).not.toHaveBeenCalled()
    expect([f.error(), f.drawn[1]!.getAttribute('aria-invalid')]).toEqual(['Sai thứ tự', 'true'])
    f.host.remove()
    const page = await make('Time', { ...TIMES, value: ['18:00', '09:00'], autoSwap: false })
    expect(page.error()).toBe('Sai thứ tự')
    await page.requestSubmit()
    expect(sent.mock.calls).toEqual([['18:00', '09:00']])
  })
  it('one emptied end is missing, and an end that the page disabled is not', async () => {
    const f = await make('Time', TIMES)
    put(f.drawn[1]!, '')
    await f.save()
    expect([sent.mock.calls.length, f.error()]).toEqual([0, 'Nhập đủ'])
    f.host.remove()
    const one = await make('Time', { ...TIMES, value: ['08:00', null], disabled: [false, true] })
    put(one.drawn[0]!, '09:00')
    await one.save()
    expect(sent.mock.calls).toEqual([['09:00']])
  })
})

it.each(['press', 'script'])('a page that binds the value with x-model has the new one when its submit handler runs, once, by a %s', async (way) => {
  const send = vi.fn()
  Object.assign(window, { send })
  const f = await make('Date', RANGE, { form: `x-data='{ due: ${JSON.stringify(OLD)} }' x-on:submit.prevent="send(JSON.stringify(due))"`, root: 'x-model="due"' })
  await press(f.drawn[0]!)
  day('2026-12-16')
  day('2026-12-18')
  if (way === 'press') await f.save()
  else await f.requestSubmit()
  expect(send.mock.calls).toEqual([[JSON.stringify(NEW)]])
})

describe('what is shown is what is sent', () => {
  it.each([
    ['range', 'Date', { value: ['2026-12-10 10:00', '2026-12-10 12:00'], time: { format: 'HH:mm' } }, '2026-12-10 '],
    ['times with autoSwap', 'Time', { ...TIMES, value: ['10:00', '12:00'], autoSwap: true }, ''],
  ] as const)('%s: any order of typing, Enter and choices', async (_, kind, config, prefix) => {
    const wrong: string[] = []
    // Each step waits for Alpine and `x-show`, so fewer runs than the other packages.
    for (const steps of sequences(100)) {
      const f = await make(kind, config)
      for (const step of steps) {
        if (step.do === 'type') {
          put(f.drawn[step.end]!, prefix + step.time)
          if (step.enter) key(f.drawn[step.end]!, 'Enter')
          await flush()
        } else if (step.do === 'hour') document.getElementById('p1')!.hidden || hour(step.hour)
        else if (step.do === 'field') await press(f.drawn[step.end]!)
        else if (step.do === 'page') await press(document.querySelector('p')!)
        else key(document.activeElement!, 'Escape')
      }
      const before = f.texts()
      await f.save()
      const says = complaint({ before, after: f.texts(), sent: sent.mock.calls as string[][], error: f.error()! })
      if (says) wrong.push(`${JSON.stringify(steps)} ${says}`)
      f.host.remove()
      await flush()
    }
    expect(wrong).toEqual([])
  }, 120000)
  it('a blocked day is refused by OK and by Enter in the other field, as by Save', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 12, 12) })
    try {
      const one = await make('Date', { value: null, time: { format: 'HH:mm' }, disabledDates: ['2026-12-12'] })
      await press(one.drawn[0]!)
      hour(9)
      document.querySelector<HTMLElement>('[data-part="ok"]')!.click()
      await flush()
      expect([one.texts(), one.error()]).toEqual([['2026-12-12 09:00'], 'Không chọn được ngày này'])
      await one.save()
      expect(sent).not.toHaveBeenCalled()
      one.host.remove()
      const two = await make('Date', { range: true, value: null, time: { format: 'HH:mm' }, disabledDates: ['2026-12-12'] })
      await press(two.drawn[0]!)
      hour(9)
      put(two.drawn[1]!, '2026-12-14 17:00')
      key(two.drawn[1]!, 'Enter')
      await two.save()
      expect([sent.mock.calls, two.error()]).toEqual([[], 'Không chọn được ngày này'])
    } finally {
      vi.useRealTimers()
    }
  })
  it('an end that the page fixed is not swapped, cleared by a new start, or filled by the next press', async () => {
    const fixed = await make('Date', { ...RANGE, disabled: [true, false] })
    put(fixed.drawn[1]!, '2026-12-05 09:00')
    await fixed.save()
    expect([sent.mock.calls, fixed.texts(), fixed.error()]).toEqual([[], ['2026-12-10 08:00', '2026-12-05 09:00'], 'Sai thứ tự'])
    fixed.host.remove()
    const start = await make('Date', { ...RANGE, disabled: [false, true] })
    await press(start.drawn[0]!)
    day('2026-12-11')
    day('2026-12-12')
    await press(document.querySelector('p')!)
    expect(start.texts()).toEqual(['2026-12-12 08:00', '2026-12-14 17:00'])
    await start.save()
    expect(sent.mock.calls).toEqual([['2026-12-12 08:00']])
  })
  // Run once with TZ=America/New_York, where the clocks skip 02:00 to 03:00 on that day.
  it('a time that nobody touched is sent as the server wrote it, also on the day of a clock change', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 2, 8, 12) })
    try {
      const f = await make('Time', { value: '02:30', format: 'HH:mm', valueFormat: 'HH:mm' })
      await f.requestSubmit()
      put(f.drawn[0]!, '02:45')
      await f.requestSubmit()
      put(f.drawn[0]!, '')
      await f.requestSubmit()
      await press(f.drawn[0]!)
      hour(2)
      await f.save()
      expect(sent.mock.calls).toEqual([['02:30'], ['02:45'], [''], ['02:00']])
    } finally {
      vi.useRealTimers()
    }
  })
})
