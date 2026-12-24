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

  it('puts the value back for one emptied field and clears for two', () => {
    mount()
    type(start(), '')
    expect(start().value).toBe('2026-12-10')
    fireEvent.change(start(), { target: { value: '' } })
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
    mount({ showTime: true, onOk }, null)
    fireEvent.click(start())
    fireEvent.click(cell('2026-12-02'))
    fireEvent.click(cell('2026-12-04'))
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
