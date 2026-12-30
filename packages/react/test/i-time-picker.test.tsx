import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { StrictMode, useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ITimePicker, type ITimePickerProps } from '../src'

let errors: ReturnType<typeof vi.spyOn>
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

const changes = vi.fn()
function Controlled(props: ITimePickerProps) {
  const [value, setValue] = useState<Date | null>(new Date(2026, 11, 14, 8, 30))
  return (
    <ITimePicker
      aria-label="Opens"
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
const mount = (props: ITimePickerProps = {}) => {
  changes.mockClear()
  errors = vi.spyOn(console, 'error')
  return render(
    <StrictMode>
      <Controlled {...props} />
    </StrictMode>,
  )
}
const input = () => screen.getByRole<HTMLInputElement>('combobox', { name: 'Opens' })
const panel = () => screen.queryByRole('dialog', { name: 'Time' })
const option = (column: string, value: number) => document.querySelector<HTMLElement>(`[data-column="${column}"] [data-value="${value}"]`)!
const press = (key: string) => fireEvent.keyDown(document.activeElement!, { key })

describe('ITimePicker', () => {
  it('moves into the columns by keyboard and changes the value only with OK', () => {
    mount()
    act(() => input().focus())
    press('ArrowDown')
    expect(document.activeElement).toBe(option('hour', 8))
    press('ArrowDown')
    press('Enter')
    expect(changes).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'OK' }))
    expect(changes.mock.calls).toEqual([[expect.any(Date)]])
    expect(input().value).toBe('09:30')
    expect(panel()).toBeNull()
    expect(document.activeElement).toBe(input())
    expect(errors).not.toHaveBeenCalled()
  })

  it('reads typed text, keeps text that does not fit with the reason and clears for none', () => {
    mount()
    const type = (text: string) => {
      fireEvent.change(input(), { target: { value: text } })
      fireEvent.keyDown(input(), { key: 'Enter' })
    }
    type('nonsense')
    expect([input().value, input().validationMessage]).toEqual(['nonsense', 'Use the format HH:mm'])
    expect(changes).not.toHaveBeenCalled()
    type('10:15')
    expect(input().value).toBe('10:15')
    type('')
    expect(changes).toHaveBeenLastCalledWith(null)
  })

  it('does not open when read only, and takes a size it does not have', () => {
    mount({ readOnly: true, size: 'huge' })
    fireEvent.click(input())
    expect(panel()).toBeNull()
    expect(input().closest('.ispa-picker')!.className).toContain('ispa-picker--base')
  })
  it('drops typed text on Escape, so leaving the field afterwards commits nothing', () => {
    mount()
    act(() => input().focus())
    fireEvent.click(input())
    fireEvent.change(input(), { target: { value: '10:15' } })
    press('Escape')
    expect(panel()).toBeNull()
    expect(input().value).toBe('08:30')
    expect(document.activeElement).toBe(input())
    act(() => input().blur())
    expect(changes).not.toHaveBeenCalled()
    expect(input().value).toBe('08:30')
  })

})
