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
})
