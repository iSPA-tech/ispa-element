import { act, fireEvent, screen } from '@testing-library/react-native'
import { IDatePicker } from '../src/components/i-date-picker'
import { IFormItem } from '../src/components/i-form-item'
import { IRangePicker } from '../src/components/i-range-picker'
import { ITimePicker } from '../src/components/i-time-picker'
import { ITimeRangePicker } from '../src/components/i-time-range-picker'
import { expectAccessible, show } from './harness'

const press = (name: string | RegExp) => fireEvent.press(screen.getByRole('button', { name }))
const step = (column: string, actionName: 'increment' | 'decrement') => fireEvent(screen.getByLabelText(column), 'accessibilityAction', { nativeEvent: { actionName } })

describe('IDatePicker', () => {
  it('chooses a day in a sheet, keeps the time of the value and refuses a disabled day', async () => {
    const change = jest.fn()
    await show(<IDatePicker label="Delivery" defaultValue={new Date(2026, 11, 18, 14, 30)} onChange={change} disabledDate={(date) => date.getDay() === 0} />)
    expect(screen.getByRole('button', { name: 'Delivery' })).toHaveAccessibilityValue({ text: '2026-12-18' })
    await press('Delivery')
    await press('Sunday, December 20, 2026')
    expect(change).not.toHaveBeenCalled()
    await press('Monday, December 21, 2026')
    expect(change).toHaveBeenLastCalledWith(new Date(2026, 11, 21, 14, 30), '2026-12-21')
    expect(screen.getByRole('button', { name: 'Delivery' })).toHaveAccessibilityValue({ text: '2026-12-21' })
    await press('Clear')
    expect(change).toHaveBeenLastCalledWith(null, '')
  })

  it('gives the first day of a week, and reaches a month through the grids', async () => {
    const change = jest.fn()
    await show(<IDatePicker label="Week" picker="week" defaultValue={new Date(2026, 11, 14)} onChange={change} />)
    await press('Week')
    await press('Choose a year')
    await press('2025')
    await press('Mar')
    await press('Wednesday, March 12, 2025')
    expect(change).toHaveBeenLastCalledWith(new Date(2025, 2, 9), '2025-W10')
  })

  it('waits for OK when it has a time', async () => {
    const change = jest.fn()
    const ok = jest.fn()
    await show(<IDatePicker label="When" showTime={{ format: 'HH:mm', minuteStep: 15 }} defaultValue={new Date(2026, 11, 18, 9, 20)} onChange={change} onOk={ok} />)
    await press('When')
    await press('Saturday, December 19, 2026')
    await step('Hour', 'increment')
    expect(change).not.toHaveBeenCalled()
    await press('OK')
    expect(change).toHaveBeenLastCalledWith(new Date(2026, 11, 19, 10, 15), '2026-12-19 10:15')
    expect(ok).toHaveBeenCalledWith(new Date(2026, 11, 19, 10, 15))
  })

  it('does not open when it is read only', async () => {
    const open = jest.fn()
    await show(<IDatePicker label="Day" readOnly defaultValue={new Date(2026, 11, 18)} onOpenChange={open} />)
    await press('Day')
    expect(open).not.toHaveBeenCalled()
    expect(screen.queryByRole('button', { name: 'Clear' })).toBeNull()
  })

  it('is readable', async () => {
    await expectAccessible(
      <>
        <IFormItem label="Date" error="Required"><IDatePicker /></IFormItem>
        <IDatePicker label="Month" picker="month" defaultValue={new Date(2026, 10, 1)} />
        <IDatePicker label="Off" disabled defaultValue={new Date(2026, 11, 1)} />
      </>,
    )
  })

  it('has a readable sheet', async () => {
    const { rerender } = await show(<IDatePicker label="Day" showTime defaultValue={new Date(2026, 11, 18)} disabledDate={(date) => date.getDay() === 0} />)
    await press('Day')
    expect(screen.getByRole('button', { name: 'Friday, December 18, 2026' })).toBeSelected()
    expect(screen.getByRole('button', { name: 'Sunday, December 6, 2026' })).toBeDisabled()
    await rerender(<></>)
    await expectAccessible(<IDatePicker label="Day" />)
  })
})

describe('IRangePicker', () => {
  it('takes a start and an end, swaps them when needed, and commits with OK', async () => {
    const change = jest.fn()
    await show(<IRangePicker label="Sale" defaultValue={[new Date(2026, 11, 7), new Date(2026, 11, 20)]} onChange={change} />)
    await press('Sale')
    await press('Tuesday, December 15, 2026')
    // A new start asks for a new end.
    expect(screen.getByRole('button', { name: 'OK' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'End date' })).toBeSelected()
    await press('Thursday, December 10, 2026')
    expect(change).not.toHaveBeenCalled()
    await press('OK')
    expect(change).toHaveBeenLastCalledWith([new Date(2026, 11, 10), new Date(2026, 11, 15)])
    expect(screen.getByRole('button', { name: 'Sale' })).toHaveAccessibilityValue({ text: 'Start date 2026-12-10, End date 2026-12-15' })
  })

  it('leaves a disabled end where it is and takes a preset otherwise', async () => {
    const change = jest.fn()
    // The empty end opens on the month of today.
    const day = (date: number) => new Date(new Date().getFullYear(), new Date().getMonth(), date)
    // The name of today goes on with ", Today".
    const named = (date: number) => new RegExp(`^${day(date).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}`)
    const view = await show(<IRangePicker label="Sale" disabled={[true, false]} value={[day(7), null]} onChange={change} />)
    await press('Sale')
    await press(named(1))
    expect(screen.getByRole('button', { name: 'OK' })).toBeDisabled()
    await press(named(9))
    await press('OK')
    expect(change).toHaveBeenLastCalledWith([day(7), day(9)])
    await view.rerender(<IRangePicker label="Sale" presets={[{ label: 'Holidays', value: [new Date(2027, 0, 3), new Date(2026, 11, 24)] }]} onChange={change} />)
    await press('Sale')
    await press('Holidays')
    expect(change).toHaveBeenLastCalledWith([new Date(2026, 11, 24), new Date(2027, 0, 3)])
  })

  it('is readable', async () => {
    await expectAccessible(
      <>
        <IRangePicker label="Empty" />
        <IRangePicker label="Full" defaultValue={[new Date(2026, 11, 7), new Date(2026, 11, 20)]} separator="to" />
        <IRangePicker label="Off" disabled />
      </>,
    )
  })
})

describe('ITimePicker', () => {
  afterEach(() => jest.useRealTimers())

  it('turns its columns by the actions of a screen reader and commits with OK', async () => {
    const change = jest.fn()
    await show(<ITimePicker label="Opens" format="hh:mm A" minuteStep={5} defaultValue={new Date(2026, 11, 1, 21, 33)} onChange={change} />)
    await press('Opens')
    expect(screen.getByLabelText('Hour')).toHaveAccessibilityValue({ text: '09' })
    expect(screen.getByLabelText('Minute')).toHaveAccessibilityValue({ text: '30' })
    await step('Hour', 'increment')
    await step('AM or PM', 'decrement')
    await step('Minute', 'decrement')
    await press('OK')
    expect(change).toHaveBeenLastCalledWith(new Date(2026, 11, 1, 10, 25))
    expect(screen.getByRole('button', { name: 'Opens' })).toHaveAccessibilityValue({ text: '10:25 AM' })
  })

  it('keeps the other column when two come to rest before the next render', async () => {
    const change = jest.fn()
    await show(<ITimePicker label="Opens" format="HH:mm" defaultValue={new Date(2026, 11, 1, 9, 0)} onChange={change} />)
    await press('Opens')
    // A row is 64 high with the font scale of 2 that the test environment reports.
    const rest = (name: string, row: number) =>
      screen.getByTestId(`ispa-wheel-${name}`, { includeHiddenElements: true }).props.onMomentumScrollEnd({ nativeEvent: { contentOffset: { x: 0, y: row * 64 } } })
    await act(async () => {
      rest('Hour', 11)
      rest('Minute', 25)
    })
    await press('OK')
    expect(change).toHaveBeenLastCalledWith(new Date(2026, 11, 1, 11, 25))
  })

  it('reports a column only when it has come to rest', async () => {
    const change = jest.fn()
    await show(<ITimePicker label="Opens" format="HH:mm" defaultValue={new Date(2026, 11, 1, 9, 0)} onChange={change} />)
    await press('Opens')
    jest.useFakeTimers()
    const wheel = screen.getByTestId('ispa-wheel-Hour', { includeHiddenElements: true })
    // A row is 64 high with the font scale of 2 that the test environment reports.
    const at = (row: number) => ({ nativeEvent: { contentOffset: { x: 0, y: row * 64 } } })
    await fireEvent(wheel, 'scrollBeginDrag', at(9))
    await fireEvent.scroll(wheel, at(11))
    await act(async () => jest.advanceTimersByTime(500))
    // The finger is still on it.
    expect(screen.getByLabelText('Hour')).toHaveAccessibilityValue({ text: '09' })
    await fireEvent(wheel, 'scrollEndDrag', at(11))
    await fireEvent.scroll(wheel, at(12))
    await act(async () => jest.advanceTimersByTime(200))
    expect(screen.getByLabelText('Hour')).toHaveAccessibilityValue({ text: '12' })
    expect(change).not.toHaveBeenCalled()
  })

  it('is readable', async () => {
    await expectAccessible(
      <>
        <ITimePicker label="Empty" />
        <ITimePicker label="Set" defaultValue={new Date(2026, 11, 1, 9, 30)} />
        <ITimePicker label="Off" disabled />
      </>,
    )
  })
})

describe('ITimeRangePicker', () => {
  it('asks for the start, then the end, and swaps them when needed', async () => {
    const change = jest.fn()
    await show(<ITimeRangePicker label="Lunch" format="HH:mm" defaultValue={[new Date(2026, 11, 1, 12, 0), new Date(2026, 11, 1, 13, 0)]} onChange={change} />)
    await press('Lunch')
    await step('Hour', 'increment')
    await press('OK')
    expect(screen.getByRole('button', { name: 'End time' })).toBeSelected()
    await step('Hour', 'decrement')
    await step('Hour', 'decrement')
    expect(change).not.toHaveBeenCalled()
    await press('OK')
    expect(change).toHaveBeenLastCalledWith([new Date(2026, 11, 1, 11, 0), new Date(2026, 11, 1, 13, 0)])
  })

  it('is readable', async () => {
    await expectAccessible(
      <>
        <IFormItem label="Lunch" error="Choose"><ITimeRangePicker /></IFormItem>
        <ITimeRangePicker label="Set" defaultValue={[new Date(2026, 11, 1, 12, 0), new Date(2026, 11, 1, 13, 0)]} />
      </>,
    )
  })
})
