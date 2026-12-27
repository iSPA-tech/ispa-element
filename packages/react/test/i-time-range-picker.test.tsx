import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { StrictMode, useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ITimeRangePicker, type ITimeRangePickerProps } from '../src'

let errors: ReturnType<typeof vi.spyOn>
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

type Range = [Date, Date] | null
const at = (hours: number, minutes = 0) => new Date(2026, 11, 14, hours, minutes)
const changes = vi.fn()
const clock = (date: Date) => `${date.getHours()}:${date.getMinutes()}`
const lastChange = () => (changes.mock.lastCall![0] as [Date, Date]).map(clock)

function Controlled({ initial, ...props }: ITimeRangePickerProps & { initial: Range }) {
  const [value, setValue] = useState<Range>(initial)
  return (
    <ITimeRangePicker
      format="HH:mm"
      {...props}
      value={value}
      onChange={(next) => {
        changes(next)
        setValue(next)
      }}
    />
  )
}
const mount = (props: ITimeRangePickerProps = {}, initial: Range = [at(8), at(17, 30)]) => {
  changes.mockClear()
  errors = vi.spyOn(console, 'error')
  return render(
    <StrictMode>
      <Controlled {...props} initial={initial} />
    </StrictMode>,
  )
}
const start = () => screen.getByRole<HTMLInputElement>('combobox', { name: 'Start time' })
const end = () => screen.getByRole<HTMLInputElement>('combobox', { name: 'End time' })
const panel = () => screen.queryByRole('dialog', { name: 'Time' })
const option = (column: string, value: number) => document.querySelector<HTMLElement>(`[data-column="${column}"] [data-value="${value}"]`)!
const ok = () => screen.getByRole('button', { name: 'OK' })
const press = (key: string) => fireEvent.keyDown(document.activeElement!, { key })
const type = (input: HTMLInputElement, text: string) => {
  fireEvent.change(input, { target: { value: text } })
  fireEvent.keyDown(input, { key: 'Enter' })
}

describe('ITimeRangePicker', () => {
  it('moves to the end with the first OK and commits a sorted pair with the second', () => {
    mount()
    fireEvent.click(start())
    fireEvent.click(option('hour', 19))
    fireEvent.click(ok())
    expect(changes).not.toHaveBeenCalled()
    fireEvent.click(option('hour', 9))
    fireEvent.click(ok())
    expect(lastChange()).toEqual(['9:30', '19:0'])
    expect([start().value, end().value]).toEqual(['09:30', '19:00'])
    expect(panel()).toBeNull()
    expect(errors).not.toHaveBeenCalled()
  })

  it('takes the focus to the columns of the end when OK is pressed from the panel', () => {
    mount({}, null)
    act(() => start().focus())
    press('ArrowDown')
    expect(document.activeElement).toBe(option('hour', 0))
    press('Enter')
    act(() => ok().focus())
    fireEvent.click(ok())
    expect(document.activeElement).toBe(option('hour', 0))
    expect((ok() as HTMLButtonElement).disabled).toBe(true)
    press('Escape')
    expect(document.activeElement).toBe(end())
    expect(changes).not.toHaveBeenCalled()
  })

  it('reads typed text once both ends are known, drops text that does not fit and clears', () => {
    mount({}, null)
    type(start(), '10:15')
    expect(start().value).toBe('10:15')
    expect(changes).not.toHaveBeenCalled()
    type(end(), 'later')
    expect(end().value).toBe('')
    type(end(), '09:00')
    expect(lastChange()).toEqual(['9:0', '10:15'])
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }))
    expect(changes).toHaveBeenLastCalledWith(null)
    expect([start().value, end().value]).toEqual(['', ''])
    expect(errors).not.toHaveBeenCalled()
  })

  it('does not open when read only, gives the other attributes to the first field and takes a size it does not have', () => {
    mount({ readOnly: true, size: 'huge', id: 'shift', status: 'error' })
    fireEvent.click(start())
    expect(panel()).toBeNull()
    expect(start().id).toBe('shift')
    expect(end().id).toBe('')
    expect(end().getAttribute('aria-invalid')).toBe('true')
    expect(start().closest('.ispa-picker')!.className).toContain('ispa-picker--base')
    expect(screen.queryByRole('button', { name: 'Clear' })).toBeNull()
  })

  // The contract: an end before the start is refused and said, unless the page asks for the swap or for an end on the next day.
  it('with autoSwap false keeps an end before the start in the fields, marks it with the reason and gives nothing to the page', () => {
    mount({ autoSwap: false })
    type(end(), '07:00')
    expect(changes).not.toHaveBeenCalled()
    expect([start().value, end().value]).toEqual(['08:00', '07:00'])
    expect(end().getAttribute('aria-invalid')).toBe('true')
    expect(start().getAttribute('aria-invalid')).toBeNull()
    expect(document.getElementById(end().getAttribute('aria-describedby')!.split(' ').at(-1)!)!.textContent).toBe('The end is before the start')
    type(end(), '08:00')
    expect(lastChange()).toEqual(['8:0', '8:0'])
    expect(end().getAttribute('aria-invalid')).toBeNull()
    expect(errors).not.toHaveBeenCalled()
  })

  it('with autoSwap false OK is off for an end before the start, and a value of the page in that order is marked too', () => {
    mount({ autoSwap: false }, [at(18), at(9)])
    expect(end().getAttribute('aria-invalid')).toBe('true')
    fireEvent.click(end())
    expect((ok() as HTMLButtonElement).disabled).toBe(true)
    fireEvent.click(option('hour', 19))
    expect((ok() as HTMLButtonElement).disabled).toBe(false)
    fireEvent.click(ok())
    expect(lastChange()).toEqual(['18:0', '19:0'])
  })

  it('with autoSwap swaps the two and says so', () => {
    mount({ autoSwap: true })
    type(end(), '07:00')
    expect(lastChange()).toEqual(['7:0', '8:0'])
    expect(document.querySelector('[data-part="hint"]')!.textContent).toBe('Swapped')
  })

  it('with allowOvernight keeps the two as entered, says "Next day" and wins over autoSwap', () => {
    mount({ allowOvernight: true, autoSwap: true })
    expect(document.querySelector('[data-part="hint"]')!.textContent).toBe('')
    type(start(), '22:00')
    expect(lastChange()).toEqual(['22:0', '17:30'])
    expect([start().value, end().value]).toEqual(['22:00', '17:30'])
    expect(document.querySelector('[data-part="hint"]')!.textContent).toBe('Next day')
    expect(end().getAttribute('aria-invalid')).toBeNull()
  })
})
