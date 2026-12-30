import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { IDatePicker, IRangePicker, ITimePicker, ITimeRangePicker } from '../src'

afterEach(cleanup)

const type = (at: number, text: string) => {
  const field = screen.getAllByRole('combobox')[at]!
  fireEvent.change(field, { target: { value: text } })
  fireEvent.keyDown(field, { key: 'Enter' })
}

// The year of `D MMM` and the day of a time are not in the text. They came from today, so a typed day moved the date to another year.
it('a typed text keeps the part of the value that the format does not show', () => {
  const change = vi.fn()
  const { rerender } = render(<IDatePicker format="D MMM" value={new Date(2024, 4, 5)} onChange={change} />)
  type(0, '6 May')
  expect(change.mock.lastCall![0]).toEqual(new Date(2024, 4, 6))
  rerender(<ITimePicker format="HH:mm" value={new Date(2024, 4, 5, 10)} onChange={change} />)
  type(0, '11:00')
  expect(change.mock.lastCall![0]).toEqual(new Date(2024, 4, 5, 11))
  rerender(<IRangePicker format="D MMM" value={[new Date(2023, 4, 5), new Date(2024, 4, 5)]} onChange={change} />)
  type(0, '6 May')
  expect(change.mock.lastCall![0]).toEqual([new Date(2023, 4, 6), new Date(2024, 4, 5)])
  type(1, '7 May')
  expect(change.mock.lastCall![0]).toEqual([new Date(2023, 4, 5), new Date(2024, 4, 7)])
  rerender(<ITimeRangePicker format="HH:mm" value={[new Date(2024, 4, 5, 10), new Date(2024, 4, 6, 12)]} onChange={change} />)
  type(0, '11:00')
  expect(change.mock.lastCall![0]).toEqual([new Date(2024, 4, 5, 11), new Date(2024, 4, 6, 12)])
})

it('without a value a typed time is of today', () => {
  const change = vi.fn()
  render(<ITimePicker format="HH:mm" value={null} onChange={change} />)
  type(0, '11:00')
  const now = new Date()
  expect(change.mock.lastCall![0]).toEqual(new Date(now.getFullYear(), now.getMonth(), now.getDate(), 11))
})
