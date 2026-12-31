import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { startTransition, StrictMode, useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { complaint, sequences } from '../../core/test/picker-sequences.ts'
import { IDatePicker, IRangePicker, ITimePicker, ITimeRangePicker } from '../src'

// What a form sends while a picker shows something that is not its value. The page sends its state, as a page with React does.
afterEach(cleanup)

const iso = (date: Date | null | undefined) => date && new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
const send = vi.fn()
const reasons = vi.fn()
let current: unknown

function Page({ initial, children, noValidate }: { initial: unknown; noValidate?: boolean; children: (value: never, onChange: (next: unknown) => void) => ReactNode }) {
  const [value, setValue] = useState(initial)
  current = value
  return (
    <>
      <form
        aria-label="Form"
        noValidate={noValidate}
        onSubmit={(event: FormEvent) => {
          event.preventDefault()
          send(Array.isArray(value) ? value.map(iso) : iso(value as Date | null))
        }}
      >
        {children(value as never, setValue)}
        <input name="note" />
        <button>Save</button>
        <p>Text</p>
      </form>
      <button type="button">Outside</button>
    </>
  )
}
function mount(initial: unknown, children: (value: never, onChange: (next: unknown) => void) => ReactNode, noValidate = false) {
  send.mockClear()
  reasons.mockClear()
  render(
    <StrictMode>
      <Page initial={initial} noValidate={noValidate}>
        {children}
      </Page>
    </StrictMode>,
  )
}
const fields = () => [...document.querySelectorAll<HTMLInputElement>('.ispa-picker input')]
const panel = () => document.querySelector('.ispa-picker-panel')
const error = () => document.querySelector('[data-part="error"]')!.textContent
const save = () => document.querySelector<HTMLButtonElement>('form > button')!
const option = (column: string, value: number) => document.querySelector<HTMLElement>(`[data-column="${column}"] [data-value="${value}"]`)!
const day = (date: string) => document.querySelector<HTMLElement>(`[role="gridcell"][data-date="${date}"]`)!
/** A press as a browser makes it: the pointer goes down, the focus moves, the click comes. */
function press(el: HTMLElement) {
  fireEvent.pointerDown(el)
  act(() => (el.matches('button, input') ? el.focus() : (document.activeElement as HTMLElement).blur()))
  fireEvent.click(el)
}
const requestSubmit = () => act(() => document.querySelector('form')!.requestSubmit())
const put = (input: HTMLInputElement, value: string) => {
  act(() => input.focus())
  fireEvent.change(input, { target: { value } })
}

const OLD = [new Date(2026, 11, 10, 8, 0), new Date(2026, 11, 14, 17, 0)]
const range = (value: never, onChange: (next: unknown) => void) => <IRangePicker value={value} onChange={onChange} onTextError={reasons} showTime={{ format: 'HH:mm' }} />
const chooseRange = () => {
  press(fields()[0]!)
  fireEvent.click(day('2026-12-16'))
  fireEvent.click(day('2026-12-18'))
}
const NEW = ['2026-12-16T08:00', '2026-12-18T17:00']

describe('a choice in the open panel that was not confirmed', () => {
  it.each([
    ['a press on Save', () => press(save())],
    ['requestSubmit', requestSubmit],
  ])('is sent with %s, once', (_, submit) => {
    mount(OLD, range)
    chooseRange()
    expect(current).toBe(OLD)
    submit()
    expect(send.mock.calls).toEqual([[NEW]])
    requestSubmit()
    expect(send.mock.calls).toEqual([[NEW], [NEW]])
  })
  it('is sent for one date with a time, a time and a pair of times', () => {
    mount(OLD[0], (value, onChange) => <IDatePicker value={value} onChange={onChange} showTime={{ format: 'HH:mm' }} />)
    press(fields()[0]!)
    fireEvent.click(day('2026-12-16'))
    press(save())
    expect(send.mock.calls).toEqual([['2026-12-16T08:00']])
    cleanup()
    mount(OLD[0], (value, onChange) => <ITimePicker value={value} onChange={onChange} format="HH:mm" />)
    press(fields()[0]!)
    fireEvent.click(option('hour', 9))
    requestSubmit()
    expect(send.mock.calls).toEqual([['2026-12-10T09:00']])
    cleanup()
    mount(OLD, (value, onChange) => <ITimeRangePicker value={value} onChange={onChange} format="HH:mm" />)
    press(fields()[0]!)
    fireEvent.click(option('hour', 9))
    press(save())
    expect(send.mock.calls).toEqual([[['2026-12-10T09:00', '2026-12-14T17:00']]])
  })
  it.each([false, true])('stops the form when it is half a pair, with noValidate %s', (noValidate) => {
    mount(OLD, range, noValidate)
    press(fields()[0]!)
    fireEvent.click(day('2026-12-16'))
    press(save())
    requestSubmit()
    expect(send).not.toHaveBeenCalled()
    expect(current).toBe(OLD)
    expect(fields().map((input) => input.value)).toEqual(['2026-12-16 08:00', ''])
    expect([error(), fields()[1]!.validationMessage, fields()[1]!.getAttribute('aria-invalid')]).toEqual(['Enter both dates', 'Enter both dates', 'true'])
    expect(reasons.mock.calls).toEqual([['Enter both dates']])
    put(fields()[1]!, '2026-12-17 09:00')
    press(save())
    expect(send.mock.calls).toEqual([[['2026-12-16T08:00', '2026-12-17T09:00']]])
    expect(reasons).toHaveBeenLastCalledWith('')
  })
  it('stops the form when a time makes it a blocked date', () => {
    mount(OLD[0], (value, onChange) => <IDatePicker value={value} onChange={onChange} showTime={{ format: 'HH:mm' }} disabledDate={(date) => date.getHours() === 9} />)
    press(fields()[0]!)
    fireEvent.click(option('hour', 9))
    press(save())
    requestSubmit()
    expect(send).not.toHaveBeenCalled()
    expect([fields()[0]!.value, error()]).toEqual(['2026-12-10 09:00', 'This date is not available'])
  })
  it('is the value after a press on another control, also outside the form', () => {
    for (const next of ['[name="note"]', 'form ~ button']) {
      mount(OLD, range)
      chooseRange()
      press(document.querySelector<HTMLElement>(next)!)
      expect((current as Date[]).map(iso)).toEqual(NEW)
      cleanup()
    }
  })
  it('goes with Escape, and does not come back', () => {
    mount(OLD, range)
    chooseRange()
    fireEvent.keyDown(fields()[0]!, { key: 'Escape' })
    expect(panel()).toBeNull()
    expect(fields()[0]!.value).toBe('2026-12-10 08:00')
    press(save())
    press(fields()[0]!)
    press(save())
    expect(send.mock.calls).toEqual([[OLD.map(iso)], [OLD.map(iso)]])
  })
  it('is the value after a press on the empty page, and half a pair stays with the reason', () => {
    mount(OLD, range)
    press(fields()[0]!)
    fireEvent.click(day('2026-12-16'))
    press(document.querySelector('p')!)
    expect([panel(), current, fields().map((el) => el.value), error()]).toEqual([null, OLD, ['2026-12-16 08:00', ''], 'Enter both dates'])
    press(fields()[1]!)
    fireEvent.click(day('2026-12-18'))
    press(document.querySelector('p')!)
    expect([(current as Date[]).map(iso), error()]).toEqual([NEW, ''])
  })
  it('is taken by Enter in the field', () => {
    mount(OLD, range)
    chooseRange()
    fireEvent.keyDown(fields()[1]!, { key: 'Enter' })
    expect((current as Date[]).map(iso)).toEqual(NEW)
    expect(panel()).toBeNull()
  })
})

describe('text that is refused', () => {
  it.each([false, true])('stays in the field and stops the form, with noValidate %s', (noValidate) => {
    mount(OLD[0], (value, onChange) => <IDatePicker value={value} onChange={onChange} onTextError={reasons} />, noValidate)
    put(fields()[0]!, '2026-02-30')
    press(save())
    requestSubmit()
    expect(send).not.toHaveBeenCalled()
    expect(fields()[0]!.value).toBe('2026-02-30')
    expect(error()).toBe('Use the format YYYY-MM-DD')
    expect(reasons.mock.calls).toEqual([['Use the format YYYY-MM-DD']])
    put(fields()[0]!, '2028-02-29')
    requestSubmit()
    expect(send.mock.calls).toEqual([['2028-02-29T00:00']])
    expect(error()).toBe('')
  })
  it('is read by the submit while the focus is still in the field', () => {
    mount(OLD, (value, onChange) => <IRangePicker value={value} onChange={onChange} />)
    put(fields()[1]!, '2026-12-20')
    requestSubmit()
    expect(send.mock.calls).toEqual([[['2026-12-10T08:00', '2026-12-20T00:00']]])
    put(fields()[1]!, '20-12-2026')
    requestSubmit()
    expect(send).toHaveBeenCalledTimes(1)
    expect(document.activeElement).toBe(fields()[1])
  })
  it('gives the value back with Escape', () => {
    mount(OLD[0], (value, onChange) => <IDatePicker value={value} onChange={onChange} />)
    put(fields()[0]!, 'soon')
    fireEvent.keyDown(fields()[0]!, { key: 'Enter' })
    expect(fields()[0]!.validity.customError).toBe(true)
    fireEvent.keyDown(fields()[0]!, { key: 'Escape' })
    expect([fields()[0]!.value, fields()[0]!.validationMessage]).toEqual(['2026-12-10', ''])
    requestSubmit()
    expect(send.mock.calls).toEqual([['2026-12-10T08:00']])
  })
  it('gives the value back when the form is reset', async () => {
    mount(OLD[0], (value, onChange) => <IDatePicker value={value} onChange={onChange} />)
    put(fields()[0]!, 'soon')
    fireEvent.keyDown(fields()[0]!, { key: 'Enter' })
    await act(async () => {
      document.querySelector('form')!.reset()
      await new Promise((done) => setTimeout(done, 5))
    })
    expect([fields()[0]!.value, fields()[0]!.validationMessage, error()]).toEqual(['2026-12-10', '', ''])
  })
  it('does not hold a form whose picker is disabled since', () => {
    function Lock() {
      const [off, setOff] = useState(false)
      return (
        <>
          <IDatePicker value={OLD[0]!} disabled={off} onTextError={reasons} />
          <button type="button" id="lock" onClick={() => setOff(true)} />
        </>
      )
    }
    mount(OLD[0], () => <Lock />)
    put(fields()[0]!, 'soon')
    fireEvent.keyDown(fields()[0]!, { key: 'Enter' })
    fireEvent.click(document.getElementById('lock')!)
    expect(fields()[0]!.value).toBe('2026-12-10')
    expect(reasons.mock.calls).toEqual([['Use the format YYYY-MM-DD'], ['']])
    requestSubmit()
    expect(send).toHaveBeenCalledTimes(1)
  })
  it('stops the form for a pair of times in the wrong order that autoSwap false refuses, and not for a bound one', () => {
    const page = (value: never, onChange: (next: unknown) => void) => <ITimeRangePicker value={value} onChange={onChange} format="HH:mm" autoSwap={false} />
    mount(OLD, page)
    put(fields()[0]!, '18:00')
    press(save())
    requestSubmit()
    expect(send).not.toHaveBeenCalled()
    expect([fields()[0]!.value, fields()[1]!.validationMessage]).toEqual(['18:00', 'The end is before the start'])
    cleanup()
    mount([...OLD].reverse(), page)
    expect([error(), fields()[1]!.validationMessage]).toEqual(['The end is before the start', ''])
    requestSubmit()
    expect(send).toHaveBeenCalledTimes(1)
  })
  it('tells the page that it is over when the picker leaves while it is refused', () => {
    mount(OLD[0], (value, onChange) => <IDatePicker value={value} onChange={onChange} onTextError={reasons} />)
    put(fields()[0]!, 'soon')
    fireEvent.keyDown(fields()[0]!, { key: 'Enter' })
    cleanup()
    expect(reasons).toHaveBeenLastCalledWith('')
  })
})

it('leaves a complete pair without the end that the page disabled', () => {
  mount([OLD[0], null], (value, onChange) => <IRangePicker value={value} onChange={onChange} disabled={[false, true]} />)
  put(fields()[0]!, '2026-12-12')
  press(save())
  expect(send.mock.calls).toEqual([[['2026-12-12T00:00', null]]])
})

describe('what is shown is what is sent', () => {
  const at = (hour: number) => new Date(2026, 11, 10, hour)
  const shortRange = (value: never, onChange: (next: unknown) => void) => <IRangePicker value={value} onChange={onChange} showTime={{ format: 'HH:mm' }} />
  const swap = (value: never, onChange: (next: unknown) => void) => <ITimeRangePicker value={value} onChange={onChange} format="HH:mm" autoSwap />
  it.each([['range', shortRange, '2026-12-10 '], ['times with autoSwap', swap, '']] as const)('%s: any order of typing, Enter and choices', (_, picker, prefix) => {
    const wrong: string[] = []
    for (const steps of sequences(300)) {
      mount([at(10), at(12)], picker)
      for (const step of steps) {
        if (step.do === 'type') {
          put(fields()[step.end]!, prefix + step.time)
          if (step.enter) fireEvent.keyDown(fields()[step.end]!, { key: 'Enter' })
        } else if (step.do === 'hour') panel() && fireEvent.click(option('hour', step.hour))
        else if (step.do === 'field') press(fields()[step.end]!)
        else if (step.do === 'page') press(document.querySelector('p')!)
        else fireEvent.keyDown(document.activeElement!, { key: 'Escape' })
      }
      const before = fields().map((el) => el.value)
      press(save())
      const sent = send.mock.calls.map(([pair]) => (pair as string[]).map((text) => prefix + text.slice(11)))
      const says = complaint({ before, after: fields().map((el) => el.value), sent, error: error() ?? '' })
      if (says) wrong.push(`${JSON.stringify(steps)} ${says}`)
      cleanup()
    }
    expect(wrong).toEqual([])
  }, 60000)

  it('a blocked day is refused by OK and by Enter in the other field, as by Save', () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 12, 12) })
    try {
      const blocked = (date: Date) => date.getDate() === 12
      mount(null, (value, onChange) => <IDatePicker value={value} onChange={onChange} showTime={{ format: 'HH:mm' }} disabledDate={blocked} />)
      press(fields()[0]!)
      fireEvent.click(option('hour', 9))
      fireEvent.click(document.querySelector('[data-part="ok"]')!)
      expect([current, fields()[0]!.value, error()]).toEqual([null, '2026-12-12 09:00', 'This date is not available'])
      press(save())
      expect(send).not.toHaveBeenCalled()
      cleanup()
      mount(null, (value, onChange) => <IRangePicker value={value} onChange={onChange} showTime={{ format: 'HH:mm' }} disabledDate={blocked} />)
      press(fields()[0]!)
      fireEvent.click(option('hour', 9))
      put(fields()[1]!, '2026-12-14 17:00')
      fireEvent.keyDown(fields()[1]!, { key: 'Enter' })
      press(save())
      expect([send.mock.calls, current, error()]).toEqual([[], null, 'This date is not available'])
    } finally {
      vi.useRealTimers()
    }
  })
  it('an end that the page fixed is not swapped, cleared by a new start, or filled by the next press', () => {
    mount(OLD, (value, onChange) => <IRangePicker value={value} onChange={onChange} showTime={{ format: 'HH:mm' }} disabled={[true, false]} />)
    put(fields()[1]!, '2026-12-05 09:00')
    press(save())
    expect([send.mock.calls, fields().map((el) => el.value), error()]).toEqual([[], ['2026-12-10 08:00', '2026-12-05 09:00'], 'The end is before the start'])
    cleanup()
    mount(OLD, (value, onChange) => <IRangePicker value={value} onChange={onChange} showTime={{ format: 'HH:mm' }} disabled={[false, true]} />)
    press(fields()[0]!)
    fireEvent.click(day('2026-12-11'))
    fireEvent.click(day('2026-12-12'))
    press(save())
    expect(send.mock.calls).toEqual([[['2026-12-12T08:00', '2026-12-14T17:00']]])
  })
  it.each(['an effect', 'a page with startTransition', 'a page that sets its state later'])('a script that submits: %s', async (how) => {
    const seen = vi.fn()
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {})
    function Late() {
      const [value, setValue] = useState<Date | null>(new Date(2026, 11, 10))
      const [asked, setAsked] = useState(0)
      const submit = () => document.querySelector('form')!.requestSubmit()
      useEffect(() => {
        if (asked) submit()
      }, [asked])
      const take = (next: Date | null) => {
        if (how === 'an effect') setValue(next)
        else if (how === 'a page with startTransition') startTransition(() => setValue(next))
        else queueMicrotask(() => setValue(next))
      }
      return (
        <form onSubmit={(event) => (event.preventDefault(), seen(iso(value)))}>
          <IDatePicker value={value} onChange={take} />
          <button type="button" onClick={() => (how === 'an effect' ? setAsked((n) => n + 1) : submit())}>Ask</button>
        </form>
      )
    }
    render(<Late />)
    put(fields()[0]!, '2026-12-20')
    await act(async () => document.querySelector<HTMLElement>('form > button')!.click())
    // `act` renders when it ends; the submit follows.
    await act(() => new Promise((done) => setTimeout(done, 50)))
    quiet.mockRestore()
    expect([seen.mock.calls, fields()[0]!.value]).toEqual([[['2026-12-20T00:00']], '2026-12-20'])
  })
})

describe('other formats that a person may type', () => {
  const type = (field: HTMLInputElement, text: string) => {
    fireEvent.change(field, { target: { value: text } })
    fireEvent.keyDown(field, { key: 'Enter' })
  }
  it('a date is taken and shown in the format of the field; a wrong one never sends the old value', () => {
    mount(new Date(2026, 11, 10), (value, onChange) => <IDatePicker value={value} onChange={onChange} format="D MMM YYYY" inputFormats={['D/M/YYYY']} />)
    type(fields()[0]!, '31/12/2026')
    expect([fields()[0]!.value, iso(current as Date)]).toEqual(['31 Dec 2026', '2026-12-31T00:00'])
    type(fields()[0]!, '31/11/2026')
    press(save())
    expect(send).not.toHaveBeenCalled()
    expect(fields()[0]!.value).toBe('31/11/2026')
    type(fields()[0]!, '30/11/2026')
    press(save())
    expect(send.mock.calls).toEqual([['2026-11-30T00:00']])
  })
  it('both ends of a range take them', () => {
    mount([null, null], (value, onChange) => <IRangePicker value={value} onChange={onChange} format="D MMM YYYY" inputFormats={['D/M/YYYY']} />)
    type(fields()[0]!, '1/2/2027')
    type(fields()[1]!, '14/2/2027')
    expect((current as Date[]).map(iso)).toEqual(['2027-02-01T00:00', '2027-02-14T00:00'])
  })
})
