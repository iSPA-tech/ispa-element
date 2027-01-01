import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { StrictMode, useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { IRangePicker, type IRangePickerProps } from '../src'

let errors: ReturnType<typeof vi.spyOn>
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

type Range = [Date, Date] | null
const changes = vi.fn()
function Controlled({ initial, ...props }: IRangePickerProps & { initial: Range }) {
  const [value, setValue] = useState<Range>(initial)
  return (
    <IRangePicker
      {...props}
      value={value}
      onChange={(next) => {
        changes(next)
        setValue(next)
      }}
    />
  )
}
const mount = (props: IRangePickerProps = {}, initial: Range = [new Date(2026, 11, 10), new Date(2026, 11, 14)]) => {
  changes.mockClear()
  errors = vi.spyOn(console, 'error')
  return render(
    <StrictMode>
      <Controlled {...props} initial={initial} />
    </StrictMode>,
  )
}
const start = () => screen.getByRole<HTMLInputElement>('combobox', { name: 'Start date' })
const end = () => screen.getByRole<HTMLInputElement>('combobox', { name: 'End date' })
const panel = () => screen.queryByRole('dialog', { name: 'Calendar' })
const cell = (iso: string) => document.querySelector<HTMLElement>(`[role="gridcell"][data-date="${iso}"]`)!
const type = (input: HTMLInputElement, text: string) => {
  fireEvent.change(input, { target: { value: text } })
  fireEvent.keyDown(input, { key: 'Enter' })
}

describe('IRangePicker', () => {
  it('swaps the two ends when the later day is chosen first', () => {
    mount()
    fireEvent.click(start())
    fireEvent.click(cell('2026-12-18'))
    expect(changes).not.toHaveBeenCalled()
    fireEvent.click(cell('2026-12-16'))
    expect(changes.mock.calls).toEqual([[[new Date(2026, 11, 16), new Date(2026, 11, 18)]]])
    expect([start().value, end().value]).toEqual(['2026-12-16', '2026-12-18'])
    expect(panel()).toBeNull()
    expect(errors).not.toHaveBeenCalled()
  })

  it('marks the range up to the day under the pointer while the end is open', () => {
    mount()
    fireEvent.click(start())
    fireEvent.click(cell('2026-12-05'))
    fireEvent.mouseEnter(cell('2026-12-09'))
    expect(cell('2026-12-07').dataset.inRange).toBe('true')
    expect(cell('2026-12-11').dataset.inRange).toBeUndefined()
    fireEvent.keyDown(document.body, { key: 'Escape' })
    expect([start().value, end().value]).toEqual(['2026-12-10', '2026-12-14'])
  })

  it('keeps a typed start until the end is known', () => {
    mount({}, null)
    type(start(), '2027-01-02')
    expect(changes).not.toHaveBeenCalled()
    expect(start().value).toBe('2027-01-02')
    type(end(), '2027-01-05')
    expect(changes.mock.calls).toEqual([[[new Date(2027, 0, 2), new Date(2027, 0, 5)]]])
  })

  it.each(['Enter', 'Tab'])('keeps both dates of a new range typed over an old one with %s', (key) => {
    const put = (input: HTMLInputElement, text: string, next: HTMLInputElement) => {
      act(() => input.focus())
      if (key === 'Enter') type(input, text)
      else fireEvent.change(input, { target: { value: text } })
      act(() => next.focus())
    }
    // Later, the start first.
    mount()
    put(start(), '2027-06-01', end())
    expect([start().value, end().value]).toEqual(['2027-06-01', '2026-12-14'])
    expect(changes).not.toHaveBeenCalled()
    put(end(), '2027-06-30', start())
    expect(changes.mock.calls).toEqual([[[new Date(2027, 5, 1), new Date(2027, 5, 30)]]])
    cleanup()
    // Earlier, the end first.
    mount()
    put(end(), '2026-01-31', start())
    expect(changes).not.toHaveBeenCalled()
    put(start(), '2026-01-01', end())
    expect(changes.mock.calls).toEqual([[[new Date(2026, 0, 1), new Date(2026, 0, 31)]]])
    expect(errors).not.toHaveBeenCalled()
  })

  it('keeps both dates of a new range typed in the open panel', () => {
    mount()
    fireEvent.click(start())
    type(start(), '2027-06-01')
    fireEvent.click(end())
    type(end(), '2027-06-30')
    expect(changes.mock.calls).toEqual([[[new Date(2027, 5, 1), new Date(2027, 5, 30)]]])
  })

  it('swaps two typed ends in the wrong order, and commits one typed end when the focus leaves the control', () => {
    mount()
    type(start(), '2027-06-30')
    type(end(), '2027-06-01')
    expect(changes.mock.calls).toEqual([[[new Date(2027, 5, 1), new Date(2027, 5, 30)]]])
    cleanup()
    mount()
    act(() => start().focus())
    type(start(), '2027-06-01')
    expect(changes).not.toHaveBeenCalled()
    act(() => start().blur())
    expect(changes.mock.calls).toEqual([[[new Date(2026, 11, 14), new Date(2027, 5, 1)]]])
  })

  it('drops the typed end with Escape in the open panel, and commits it with a press outside', () => {
    mount()
    act(() => start().focus())
    fireEvent.click(start())
    type(start(), '2027-06-01')
    fireEvent.keyDown(start(), { key: 'Escape' })
    act(() => start().blur())
    expect([start().value, end().value]).toEqual(['2026-12-10', '2026-12-14'])
    expect(changes).not.toHaveBeenCalled()
    fireEvent.click(start())
    type(start(), '2027-06-01')
    fireEvent.pointerDown(document.body) // no field has the focus, so none will blur
    expect(changes.mock.calls).toEqual([[[new Date(2026, 11, 14), new Date(2027, 5, 1)]]])
  })

  it('drops text that was not read yet with Escape in the open panel', () => {
    mount()
    act(() => start().focus())
    fireEvent.click(start())
    fireEvent.change(start(), { target: { value: '2027-06-01' } })
    fireEvent.keyDown(start(), { key: 'Escape' })
    expect(start().value).toBe('2026-12-10')
    act(() => start().blur())
    expect(changes).not.toHaveBeenCalled()
  })

  it('refuses one emptied field and clears for two', () => {
    mount()
    type(start(), '')
    expect([start().value, start().validationMessage]).toEqual(['', 'Enter both dates'])
    expect(changes).not.toHaveBeenCalled()
    fireEvent.change(end(), { target: { value: '' } })
    fireEvent.keyDown(end(), { key: 'Enter' })
    expect(changes.mock.calls).toEqual([[null]])
  })

  it('reads the text of a field that loses the focus', () => {
    mount()
    act(() => end().focus())
    fireEvent.change(end(), { target: { value: '2026-12-20' } })
    act(() => end().blur())
    expect(changes.mock.calls).toEqual([[[new Date(2026, 11, 10), new Date(2026, 11, 20)]]])
  })

  it('commits a range with a time only with OK', () => {
    const onOk = vi.fn()
    // Without a value the calendar opens on the month of today.
    const month = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`
    mount({ showTime: true, onOk }, null)
    fireEvent.click(start())
    fireEvent.click(cell(`${month}-02`))
    fireEvent.click(cell(`${month}-04`))
    expect(changes).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'OK' }))
    expect(onOk).toHaveBeenCalledTimes(1)
    expect(changes).toHaveBeenCalledTimes(1)
  })

  it('does not open with both ends disabled, and takes a size it does not have', () => {
    mount({ disabled: [true, true], size: 'huge' })
    fireEvent.click(start())
    expect(panel()).toBeNull()
    expect(start().closest('.ispa-picker')!.className).toContain('ispa-picker--base')
  })
})
