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

  it('reads typed text once both ends are known, keeps text that does not fit with the reason and clears', () => {
    mount({}, null)
    type(start(), '10:15')
    expect(start().value).toBe('10:15')
    expect(changes).not.toHaveBeenCalled()
    type(end(), 'later')
    expect([end().value, end().validationMessage]).toEqual(['later', 'Use the format HH:mm'])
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
    fireEvent.blur(end())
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

  it.each<ITimeRangePickerProps>([{}, { autoSwap: true }])('%o: Enter alone gives nothing and keeps the typed end in its field', (props) => {
    mount(props)
    act(() => end().focus())
    type(end(), '07:00')
    expect(changes).not.toHaveBeenCalled()
    expect([start().value, end().value]).toEqual(['08:00', '07:00'])
    act(() => end().blur())
    expect(changes).toHaveBeenCalledTimes(1)
    expect(lastChange()).toEqual(['7:0', '8:0'])
  })

  describe('a new range typed over an old one', () => {
    const OLD: Range = [at(8), at(10)]
    const put = (key: string, input: HTMLInputElement, text: string, next: HTMLInputElement | null, opened = false) => {
      act(() => input.focus())
      if (opened) fireEvent.click(input)
      fireEvent.change(input, { target: { value: text } })
      fireEvent.keyDown(input, { key })
      act(() => (next ? next.focus() : input.blur()))
    }
    const shown = () => [start().value, end().value]
    const all = () => changes.mock.calls.map(([pair]) => (pair as [Date, Date]).map(clock))
    const hint = () => document.querySelector('[data-part="hint"]')!.textContent
    const KEYS = [['Enter', false], ['Enter', true], ['Tab', false], ['Tab', true]] as const

    describe.each<ITimeRangePickerProps>([{}, { autoSwap: true }, { autoSwap: false }])('%o', (props) => {
      it.each(KEYS)('with %s keeps both times (panel open: %s)', (key, opened) => {
        mount(props, OLD)
        put(key, start(), '14:00', end(), opened)
        expect(shown()).toEqual(['14:00', '10:00'])
        expect(changes).not.toHaveBeenCalled()
        put(key, end(), '16:00', null, opened)
        expect(all()).toEqual([['14:0', '16:0']])
        cleanup()
        mount(props, OLD)
        put(key, end(), '06:00', start(), opened)
        expect(changes).not.toHaveBeenCalled()
        put(key, start(), '05:00', null, opened)
        expect(all()).toEqual([['5:0', '6:0']])
        expect(errors).not.toHaveBeenCalled()
      })

      it.each([true, false])('Escape in the open panel drops the typed end (read by Enter before: %s)', (read) => {
        mount(props, OLD)
        act(() => start().focus())
        fireEvent.click(start())
        fireEvent.change(start(), { target: { value: '14:00' } })
        if (read) fireEvent.keyDown(start(), { key: 'Enter' })
        fireEvent.keyDown(start(), { key: 'Escape' })
        expect(shown()).toEqual(['08:00', '10:00'])
        act(() => start().blur())
        expect(shown()).toEqual(['08:00', '10:00'])
        expect(changes).not.toHaveBeenCalled()
      })
    })

    it.each(['Enter', 'Tab'])('one typed end, then leaving with %s: swapped, or refused with autoSwap false', (key) => {
      for (const props of [{}, { autoSwap: true }]) {
        mount(props, OLD)
        put(key, start(), '14:00', null)
        expect(all()).toEqual([['10:0', '14:0']])
        cleanup()
      }
      mount({ autoSwap: false }, OLD)
      put(key, start(), '14:00', null)
      expect(changes).not.toHaveBeenCalled()
      expect(shown()).toEqual(['14:00', '10:00'])
      expect(end().getAttribute('aria-invalid')).toBe('true')
    })

    it('a press outside commits the typed end when no field has the focus', () => {
      mount({}, OLD)
      fireEvent.click(start())
      type(start(), '14:00')
      expect(changes).not.toHaveBeenCalled()
      fireEvent.pointerDown(document.body)
      expect(all()).toEqual([['10:0', '14:0']])
    })

    it('swaps two typed ends, and does not say so while a new end waits', () => {
      mount({ autoSwap: true }, OLD)
      put('Enter', start(), '16:00', end())
      put('Enter', end(), '14:00', start())
      expect(all()).toEqual([['14:0', '16:0']])
      expect(hint()).toBe('Swapped')
      put('Enter', start(), '18:00', end())
      expect(hint()).toBe('')
      expect(changes).toHaveBeenCalledTimes(1)
    })

    it.each(['Enter', 'Tab'])('with no old value %s waits for the other end', (key) => {
      mount({}, null)
      put(key, start(), '14:00', end())
      expect(changes).not.toHaveBeenCalled()
      put(key, end(), '16:00', null)
      expect(all()).toEqual([['14:0', '16:0']])
    })

    it.each(['Enter', 'Tab'])('allowOvernight keeps each end where it was typed with %s', (key) => {
      mount({ allowOvernight: true }, OLD)
      put(key, start(), '14:00', end())
      put(key, end(), '16:00', null)
      expect(lastChange()).toEqual(['14:0', '16:0'])
      cleanup()
      mount({ allowOvernight: true }, OLD)
      put(key, start(), '14:00', null)
      expect(all()).toEqual([['14:0', '10:0']])
    })
  })
})

// "Swapped" says what happened to the pair in the fields. It goes with that pair.
describe('ITimeRangePicker with autoSwap, after the value is cleared', () => {
  const hint = () => document.querySelector('[data-part="hint"]')!.textContent
  const swap = () => {
    end().focus()
    type(end(), '07:00')
    fireEvent.blur(end())
    expect(hint()).toBe('Swapped')
  }

  it('the clear button takes "Swapped" away', () => {
    mount({ autoSwap: true })
    swap()
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }))
    expect([start().value, end().value]).toEqual(['', ''])
    expect(hint()).toBe('')
  })

  it('emptying both fields takes "Swapped" away', () => {
    mount({ autoSwap: true })
    swap()
    fireEvent.change(start(), { target: { value: '' } })
    fireEvent.change(end(), { target: { value: '' } })
    fireEvent.keyDown(end(), { key: 'Enter' })
    expect(hint()).toBe('')
  })

  it('a value that the page sets to null takes "Swapped" away, and a later value does not bring it back', () => {
    let set!: (value: Range) => void
    function Page() {
      const [value, setValue] = useState<Range>([at(8), at(17)])
      set = setValue
      return <ITimeRangePicker format="HH:mm" autoSwap value={value} onChange={setValue} />
    }
    render(<Page />)
    swap()
    act(() => set(null))
    expect(hint()).toBe('')
    act(() => set([at(9), at(10)]))
    expect(hint()).toBe('')
  })
})
