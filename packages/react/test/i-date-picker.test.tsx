import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { StrictMode, useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { IDatePicker, type IDatePickerProps } from '../src'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

const changes = vi.fn()
function Controlled({ initial = new Date(2026, 11, 14), ...props }: IDatePickerProps & { initial?: Date | null }) {
  const [value, setValue] = useState<Date | null>(initial)
  return (
    <IDatePicker
      aria-label="Due"
      {...props}
      value={value}
      onChange={(next, text) => {
        changes(next, text)
        setValue(next)
      }}
    />
  )
}
const mount = (props: IDatePickerProps & { initial?: Date | null } = {}) => {
  changes.mockClear()
  return render(
    <StrictMode>
      <Controlled {...props} />
    </StrictMode>,
  )
}

const input = () => screen.getByRole<HTMLInputElement>('combobox')
const panel = () => screen.queryByRole('dialog')
const cell = (iso: string) => document.querySelector<HTMLElement>(`[role="gridcell"][data-date="${iso}"]`)!
const key = (el: Element, name: string, init: KeyboardEventInit = {}) => fireEvent.keyDown(el, { key: name, ...init })
const press = (name: string, init?: KeyboardEventInit) => key(document.activeElement!, name, init)
const open = () => fireEvent.click(input())
const enterGrid = () => {
  act(() => input().focus())
  key(input(), 'ArrowDown')
}
const type = (text: string) => {
  fireEvent.change(input(), { target: { value: text } })
  key(input(), 'Enter')
}

describe('IDatePicker', () => {
  it('reads the typed text on Enter, once', () => {
    mount()
    type('2027-01-02')
    expect(changes).toHaveBeenCalledTimes(1)
    expect(changes).toHaveBeenCalledWith(new Date(2027, 0, 2), '2027-01-02')
    expect(input().value).toBe('2027-01-02')
  })

  it('keeps text that does not fit and a disabled day with the reason, and shows the value that the page keeps', () => {
    mount({ disabledDate: (d) => d.getDay() === 0 })
    for (const [text, reason] of [['nonsense', 'Use the format YYYY-MM-DD'], ['2026-13-40', 'Use the format YYYY-MM-DD'], ['2026-12-20', 'This date is not available']] as const) {
      type(text)
      expect([input().value, input().validationMessage, input().getAttribute('aria-invalid')]).toEqual([text, reason, 'true'])
      expect(document.getElementById(input().getAttribute('aria-describedby')!)!.textContent).toBe(reason)
    }
    expect(changes).not.toHaveBeenCalled()
    cleanup()
    render(<IDatePicker value={new Date(2026, 11, 14)} />)
    type('2027-01-02')
    expect(input().value).toBe('2026-12-14')
  })

  it('reads the text when the field is left', () => {
    mount()
    act(() => input().focus())
    fireEvent.change(input(), { target: { value: '2027-03-04' } })
    act(() => input().blur())
    expect(changes).toHaveBeenCalledWith(new Date(2027, 2, 4), '2027-03-04')
  })

  it('clears with the button and with emptied text, not without allowClear', () => {
    mount()
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }))
    expect(changes).toHaveBeenCalledWith(null, '')
    expect(input().value).toBe('')
    expect(screen.queryByRole('button', { name: 'Clear' })).toBeNull()
    cleanup()
    mount()
    type('')
    expect(changes).toHaveBeenCalledWith(null, '')
    cleanup()
    mount({ allowClear: false })
    type('')
    expect(changes).not.toHaveBeenCalled()
    expect(input().value).toBe('2026-12-14')
  })

  it('chooses a day, closes and focuses the field', () => {
    const onOpenChange = vi.fn()
    mount({ onOpenChange })
    open()
    expect(input().getAttribute('aria-expanded')).toBe('true')
    expect(input().getAttribute('aria-controls')).toBe(panel()!.id)
    expect(panel()!.parentElement).toBe(document.body)
    fireEvent.click(cell('2026-12-20'))
    expect(changes).toHaveBeenCalledTimes(1)
    expect(panel()).toBeNull()
    expect(input().value).toBe('2026-12-20')
    expect(document.activeElement).toBe(input())
    expect(onOpenChange.mock.calls).toEqual([[true], [false]])
  })

  it('moves in the grid with the keyboard and chooses with Enter', () => {
    mount()
    enterGrid()
    expect(document.activeElement).toBe(cell('2026-12-14'))
    for (const [name, iso, shiftKey] of [
      ['ArrowRight', '2026-12-15'], ['ArrowDown', '2026-12-22'], ['ArrowLeft', '2026-12-21'],
      ['PageUp', '2026-11-21'], ['PageDown', '2026-12-21'], ['PageUp', '2025-12-21', true],
    ] as const) {
      press(name, { shiftKey })
      expect(document.activeElement).toBe(cell(iso))
    }
    expect(document.querySelectorAll('[role="gridcell"][tabindex="0"]')).toHaveLength(1)
    press('Enter')
    expect(changes).toHaveBeenCalledTimes(1)
    expect(panel()).toBeNull()
    expect(document.activeElement).toBe(input())
  })

  it('reads the month names back that it writes, in its locale', () => {
    mount({ format: 'D MMMM YYYY', locale: 'vi' })
    expect(input().value).toBe('14 Tháng 12 2026')
    fireEvent.change(input(), { target: { value: '16 tháng 1 2026' } })
    fireEvent.keyDown(input(), { key: 'Enter' })
    expect(changes).toHaveBeenCalledTimes(1)
    expect(changes.mock.calls[0]![0]).toEqual(new Date(2026, 0, 16))
    fireEvent.change(input(), { target: { value: '17 January 2026' } })
    fireEvent.keyDown(input(), { key: 'Enter' })
    expect(changes).toHaveBeenCalledTimes(1)
  })

  it('closes on Escape, keeps the value and returns the focus', () => {
    mount()
    enterGrid()
    press('ArrowRight')
    press('Escape')
    expect(panel()).toBeNull()
    expect(changes).not.toHaveBeenCalled()
    expect(document.activeElement).toBe(input())
  })

  it('closes on a press outside and on Tab in the field', () => {
    mount()
    open()
    fireEvent.pointerDown(document.body)
    expect(panel()).toBeNull()
    act(() => input().focus())
    open()
    press('Tab')
    expect(panel()).toBeNull()
  })

  it('does not choose a disabled day, which the keyboard still reaches', () => {
    mount({ disabledDate: (d) => d.getDay() === 0 })
    open()
    expect(cell('2026-12-20').getAttribute('aria-disabled')).toBe('true')
    fireEvent.click(cell('2026-12-20'))
    enterGrid()
    press('ArrowDown')
    press('ArrowLeft')
    expect(document.activeElement).toBe(cell('2026-12-20'))
    press('Enter')
    expect(changes).not.toHaveBeenCalled()
    expect(panel()).not.toBeNull()
  })

  it('needs OK with a time', () => {
    const onOk = vi.fn()
    mount({ showTime: true, initial: new Date(2026, 11, 14, 8, 30), onOk })
    open()
    fireEvent.click(cell('2026-12-16'))
    fireEvent.click(document.querySelector('[data-column="hour"] [data-value="9"]')!)
    expect(changes).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'OK' }))
    expect(changes).toHaveBeenCalledTimes(1)
    expect(changes).toHaveBeenCalledWith(new Date(2026, 11, 16, 9, 30), '2026-12-16 09:30:00')
    expect(onOk).toHaveBeenCalledWith(new Date(2026, 11, 16, 9, 30))
    expect(panel()).toBeNull()
  })

  it('takes a preset, and a month from the month grid', () => {
    mount({ presets: [{ label: 'Christmas', value: new Date(2026, 11, 25) }] })
    open()
    fireEvent.click(screen.getByRole('button', { name: 'Christmas' }))
    expect(input().value).toBe('2026-12-25')
    open()
    // Named after what is seen; what they do is the description.
    expect(screen.getByRole('button', { name: 'December' }).title).toBe('Choose a month')
    expect(screen.getByRole('button', { name: '2026' }).title).toBe('Choose a year')
    cleanup()
    mount({ picker: 'month' })
    open()
    fireEvent.click(document.querySelector('[data-month="2026-03"]')!)
    expect(changes).toHaveBeenCalledWith(new Date(2026, 2, 1), '2026-03')
  })

  it('does not open or clear when it is read only or disabled', () => {
    for (const props of [{ readOnly: true }, { disabled: true }]) {
      mount(props)
      open()
      key(input(), 'ArrowDown')
      key(input(), 'Enter')
      expect(panel()).toBeNull()
      expect(screen.queryByRole('button', { name: 'Clear' })).toBeNull()
      expect(changes).not.toHaveBeenCalled()
      cleanup()
    }
  })

  it('puts the panel inside an open dialog, and class, style and other attributes where they belong', () => {
    render(
      <dialog open>
        <IDatePicker className="w-64" style={{ marginTop: 1 }} id="due" name="due" status="error" />
      </dialog>,
    )
    expect(input().id).toBe('due')
    expect(input().name).toBe('due')
    expect(input().getAttribute('aria-invalid')).toBe('true')
    const root = input().closest<HTMLElement>('.ispa-picker')!
    expect(root.className).toContain('w-64')
    // A width of the page replaces the default one.
    expect(root.className).not.toContain('ispa-date-picker--sized')
    expect(root.style.marginTop).toBe('1px')
    open()
    expect(screen.getByRole('dialog', { name: 'Calendar' }).parentElement!.tagName).toBe('DIALOG')
  })
  it('drops typed text on Escape, so leaving the field afterwards commits nothing', () => {
    mount()
    act(() => input().focus())
    open()
    fireEvent.change(input(), { target: { value: '2027-03-04' } })
    press('Escape')
    expect(panel()).toBeNull()
    expect(input().value).toBe('2026-12-14')
    expect(document.activeElement).toBe(input())
    act(() => input().blur())
    expect(changes).not.toHaveBeenCalled()
    expect(input().value).toBe('2026-12-14')
  })

})
