import { act, fireEvent, screen, userEvent } from '@testing-library/react-native'
import { useState } from 'react'
import { IButton } from '../src/components/i-button'
import { ICheckboxGroup } from '../src/components/i-checkbox'
import { IDatePicker } from '../src/components/i-date-picker'
import { IEditableText } from '../src/components/i-editable-text'
import { IInputNumber } from '../src/components/i-input-number'
import { IModal } from '../src/components/i-modal'
import { IPopconfirm } from '../src/components/i-popconfirm'
import { IRangePicker } from '../src/components/i-range-picker'
import { ITimePicker } from '../src/components/i-time-picker'
import { ITimeRangePicker } from '../src/components/i-time-range-picker'
import { show } from './harness'

// What a person does faster than the screen: a press without a blur, a second press while a panel moves out, OK while a column turns, an answer
// that comes after the person has gone on.

const button = (name: string | RegExp) => screen.getByRole('button', { name })
const press = (name: string | RegExp) => fireEvent.press(button(name))
const tick = (ms = 1000) => act(async () => void jest.advanceTimersByTime(ms))
const later = () => {
  let done!: (value?: unknown) => void
  let fail!: (reason?: unknown) => void
  const promise = new Promise((resolve, reject) => ([done, fail] = [resolve, reject]))
  return { promise, done: (value?: unknown) => act(async () => done(value)), fail: () => act(async () => fail(new Error('offline'))) }
}

beforeEach(() => jest.useFakeTimers())
afterEach(() => {
  jest.useRealTimers()
  jest.restoreAllMocks()
})

describe('IInputNumber and a button beside it', () => {
  const user = () => userEvent.setup({ advanceTimers: jest.advanceTimersByTime })
  function Page({ save, first = 5, min, max, precision, takes = () => true }: { save: (value: number | null) => void; first?: number; min?: number; max?: number; precision?: number; takes?: (next: number | null) => boolean }) {
    const [value, setValue] = useState<number | null>(first)
    return (
      <>
        <IInputNumber label="Seats" value={value} min={min} max={max} precision={precision} onChange={(next) => takes(next) && setValue(next)} />
        <IButton onPress={() => save(value)}>Save</IButton>
      </>
    )
  }
  const type = async (text: string) => {
    await fireEvent(screen.getByLabelText('Seats'), 'focus')
    await fireEvent.changeText(screen.getByLabelText('Seats'), text)
  }
  const shown = () => screen.getByLabelText('Seats').props.value

  it.each([
    ['above the maximum', { max: 10 }, '99', 10],
    ['below the minimum', { min: 10, first: 20 }, '5', 10],
    ['unreadable', { max: 10 }, 'abc', 5],
    ['with a comma', {}, '12,5', 12.5],
    ['with more decimals than are kept', { precision: 1 }, '7.26', 7.3],
    ['emptied', {}, '', null],
  ])('a press saves what the field shows: %s', async (_, props, text, expected) => {
    const save = jest.fn()
    await show(<Page save={save} {...props} />)
    await type(text)
    await user().press(button('Save'))
    expect(save.mock.calls).toEqual([[expected]])
    expect(shown() === '' ? null : Number(shown())).toBe(expected)
  })

  it('does the same for a screen reader, which presses without a finger', async () => {
    const save = jest.fn()
    await show(<Page save={save} max={10} />)
    await type('99')
    await press('Save')
    await tick()
    expect(save.mock.calls).toEqual([[10]])
  })

  it('keeps the plain number for typing when a press settles a formatted field', async () => {
    const change = jest.fn()
    await show(
      <>
        <IInputNumber label="Seats" defaultValue={5} max={10} formatter={(text) => `${text} kg`} onChange={change} />
        <IButton onPress={() => {}}>Other</IButton>
      </>,
    )
    await type('99')
    await press('Other')
    expect(shown()).toBe('10')
    await fireEvent(screen.getByLabelText('Seats'), 'blur')
    expect(shown()).toBe('10 kg')
    expect(change.mock.calls).toEqual([[10]])
  })

  it('settles before a long press too', async () => {
    const save = jest.fn()
    const long = jest.fn()
    function Long() {
      const [value, setValue] = useState<number | null>(5)
      return (
        <>
          <IInputNumber label="Seats" value={value} max={50} onChange={(next) => (save(next), setValue(next))} />
          <IButton onLongPress={() => long(value)}>Hold</IButton>
        </>
      )
    }
    await show(<Long />)
    await type('99')
    await fireEvent(button('Hold'), 'longPress')
    await tick(0)
    expect(long.mock.calls).toEqual([[50]])
    await type('98')
    save.mockClear()
    await fireEvent(button('Decrease'), 'longPress')
    await tick(0)
    await fireEvent(button('Decrease'), 'pressOut')
    expect(save.mock.calls.at(-1)).toEqual([49])
    await tick()
    expect(save.mock.calls.at(-1)).toEqual([49])
  })

  it('leaves a number alone that is still being typed', async () => {
    const save = jest.fn()
    await show(<Page save={save} min={10} first={20} />)
    await type('1')
    expect(shown()).toBe('1')
    await fireEvent.changeText(screen.getByLabelText('Seats'), '15')
    await user().press(button('Save'))
    expect(save.mock.calls).toEqual([[15]])
  })

  it('shows the value of an app that does not take the number', async () => {
    const save = jest.fn()
    await show(<Page save={save} takes={(next) => next !== null && next % 5 === 0} />)
    await type('7')
    await fireEvent(screen.getByLabelText('Seats'), 'blur')
    await user().press(button('Save'))
    expect(save.mock.calls).toEqual([[5]])
    expect(shown()).toBe('5')
  })
})

describe('IPopconfirm', () => {
  const ask = (onConfirm: () => unknown, rest = {}) => (
    <IPopconfirm title="Delete it?" onConfirm={onConfirm} {...rest}>
      <IButton>Open</IButton>
    </IPopconfirm>
  )

  it.each([
    ['at once', () => undefined],
    ['later', () => Promise.resolve()],
  ])('runs OK once although it is pressed again while the panel moves out: %s', async (_, work) => {
    const confirm = jest.fn(work)
    await show(ask(confirm))
    await press('Open')
    await tick()
    await press('OK')
    // Animations end with the next timer here, so this is the moment of the movement. By text, which is also there without a role.
    await fireEvent.press(screen.getByText('OK', { includeHiddenElements: true }))
    await tick()
    expect(confirm).toHaveBeenCalledTimes(1)
    expect(screen.queryByText('Delete it?')).toBeNull()
    await press('Open')
    await tick()
    await press('OK')
    expect(confirm).toHaveBeenCalledTimes(2)
  })

  it.each([
    ['rejects', () => Promise.reject(new Error('offline'))],
    ['throws', () => { throw new Error('offline') }],
  ])('stays open to try again when the work %s', async (_, fails) => {
    const open = jest.fn()
    const confirm = jest.fn<unknown, []>().mockImplementationOnce(fails).mockReturnValueOnce(Promise.resolve())
    await show(ask(confirm, { onOpenChange: open }))
    await press('Open')
    await tick()
    await press('OK')
    await tick()
    expect(screen.getByText('Delete it?')).toBeTruthy()
    expect(button('OK')).not.toBeBusy()
    expect(open.mock.calls).toEqual([[true]])
    await press('OK')
    await tick()
    expect(screen.queryByText('Delete it?')).toBeNull()
    expect(open.mock.calls).toEqual([[true], [false]])
    expect(confirm).toHaveBeenCalledTimes(2)
  })

  it('is not busy when the work is done and the app keeps it open', async () => {
    const confirm = jest.fn(() => Promise.resolve())
    await show(ask(confirm, { open: true }))
    await tick()
    await press('OK')
    await tick()
    expect(button('OK')).not.toBeBusy()
    expect(button('Cancel')).toBeEnabled()
    await press('OK')
    expect(confirm).toHaveBeenCalledTimes(2)
  })

  it.each(['done', 'fail'] as const)('does not hear an old answer in a question that was opened again: %s', async (ends) => {
    const old = later()
    const next = later()
    const confirm = jest.fn<unknown, []>().mockReturnValueOnce(old.promise).mockReturnValueOnce(next.promise)
    await show(ask(confirm))
    await press('Open')
    await tick()
    await press('OK')
    await fireEvent.press(screen.getByTestId('ispa-scrim', { includeHiddenElements: true }))
    await tick()
    await press('Open')
    await tick()
    await press('OK')
    await old[ends]()
    await tick()
    expect(screen.getByText('Delete it?')).toBeTruthy()
    expect(button('OK')).toBeBusy()
    await next.done()
    await tick()
    expect(screen.queryByText('Delete it?')).toBeNull()
  })

  it('says nothing more after its screen is gone', async () => {
    const work = later()
    const open = jest.fn()
    const error = jest.spyOn(console, 'error').mockImplementation(() => {})
    const view = await show(ask(() => work.promise, { onOpenChange: open }))
    await press('Open')
    await press('OK')
    await view.unmount()
    await work.done()
    expect(open.mock.calls).toEqual([[true]])
    expect(error).not.toHaveBeenCalled()
  })
})

describe('IModal', () => {
  function Page({ save, onCancel }: { save: () => Promise<unknown>; onCancel?: () => void }) {
    const [open, setOpen] = useState(true)
    return (
      <>
        <IButton onPress={() => setOpen(true)}>Open</IButton>
        <IButton onPress={() => setOpen(false)}>Leave</IButton>
        <IModal open={open} title="Rename" onCancel={onCancel} onClose={() => setOpen(false)} onOk={() => save().then(() => setOpen(false))}>Body</IModal>
      </>
    )
  }

  it('runs OK once, also while it moves out', async () => {
    const save = jest.fn(() => Promise.resolve())
    await show(<Page save={save} />)
    await tick()
    await act(async () => {
      // Two presses before the next render.
      const { onClick } = screen.getByRole('button', { name: 'OK' }).props
      const event = { stopPropagation() {}, preventDefault() {}, persist() {}, nativeEvent: {} }
      onClick(event)
      onClick(event)
    })
    if (screen.queryByText('Rename')) await fireEvent.press(screen.getByText('OK'))
    await tick()
    expect(save).toHaveBeenCalledTimes(1)
  })

  it('cannot be cancelled while OK works, and can again when it failed', async () => {
    const work = later()
    const cancel = jest.fn()
    await show(<Page save={() => work.promise} onCancel={cancel} />)
    await tick()
    await press('OK')
    for (const name of ['Cancel', 'Close']) {
      expect(button(name)).toBeDisabled()
      await press(name)
    }
    await fireEvent.press(screen.getByTestId('ispa-modal-mask', { includeHiddenElements: true }))
    await act(async () => screen.getByLabelText('Rename').props.onAccessibilityEscape())
    expect(cancel).not.toHaveBeenCalled()
    await work.fail()
    expect(button('OK')).not.toBeBusy()
    await press('Cancel')
    expect(cancel).toHaveBeenCalledTimes(1)
  })

  it('does not hear an old answer after the app closed and opened it', async () => {
    const works = [later(), later()]
    let at = 0
    const save = jest.fn(() => works[at++]!.promise)
    const Fixed = ({ open }: { open: boolean }) => <IModal open={open} title="Rename" onOk={save}>Body</IModal>
    const view = await show(<Fixed open />)
    await press('OK')
    await view.rerender(<Fixed open={false} />)
    await tick()
    await view.rerender(<Fixed open />)
    await tick()
    await press('OK')
    expect(save).toHaveBeenCalledTimes(2)
    await works[0]!.done()
    expect(button('OK')).toBeBusy()
    await works[1]!.done()
    expect(button('OK')).not.toBeBusy()
  })
})

// A row is 64 high with the font scale of 2 that the test environment reports.
const at = (row: number) => ({ nativeEvent: { contentOffset: { x: 0, y: row * 64 } } })
const wheel = (name: string) => screen.getByTestId(`ispa-wheel-${name}`, { includeHiddenElements: true })
/** The finger throws a column, which has not come to rest when this ends. */
async function fling(name: string, from: number, to: number) {
  const column = wheel(name)
  await fireEvent(column, 'scrollBeginDrag', at(from))
  await fireEvent.scroll(column, at(to))
  await fireEvent(column, 'scrollEndDrag', at(to))
  return column
}
const day = (hour: number, minute = 0, date = 1) => new Date(2026, 11, date, hour, minute)

describe('a time column that still turns', () => {
  it('OK takes the row in the band', async () => {
    const change = jest.fn()
    await show(<ITimePicker label="Opens" format="HH:mm" defaultValue={day(9)} onChange={change} />)
    await press('Opens')
    await fling('Hour', 9, 12)
    await press('OK')
    await tick()
    expect(change.mock.calls).toEqual([[day(12)]])
  })

  it('OK takes two columns that turn at once', async () => {
    const change = jest.fn()
    await show(<ITimePicker label="Opens" format="HH:mm" defaultValue={day(9)} onChange={change} />)
    await press('Opens')
    await fling('Hour', 9, 12)
    await fling('Minute', 0, 30)
    await press('OK')
    expect(change.mock.calls).toEqual([[day(12, 30)]])
  })

  it('Now wins over a column that comes to rest after it', async () => {
    jest.setSystemTime(day(15, 20))
    const change = jest.fn()
    await show(<ITimePicker label="Opens" format="HH:mm" defaultValue={day(9)} onChange={change} />)
    await press('Opens')
    await fling('Hour', 9, 12)
    await press('Now')
    await tick()
    await press('OK')
    expect(change.mock.calls).toEqual([[day(15, 20)]])
  })

  it('keeps a time between the steps that nobody turned', async () => {
    const change = jest.fn()
    await show(<IRangePicker label="Sale" showTime={{ format: 'HH:mm', minuteStep: 15 }} defaultValue={[day(9, 7), day(17, 7, 3)]} onChange={change} />)
    await press('Sale')
    await press('OK')
    expect(change.mock.calls).toEqual([[[day(9, 7), day(17, 7, 3)]]])
  })

  it.each(['OK', 'End time'])('a time range: the start keeps its own turn when %s is pressed', async (name) => {
    const change = jest.fn()
    await show(<ITimeRangePicker label="Open" format="HH:mm" defaultValue={[day(9), day(17)]} onChange={change} />)
    await press('Open')
    const column = await fling('Hour', 9, 12)
    const { onMomentumScrollEnd } = column.props
    await press(name)
    // The column of the start comes to rest late.
    await act(async () => onMomentumScrollEnd(at(13)))
    await tick()
    await press('OK')
    expect(change.mock.calls).toEqual([[[day(12), day(17)]]])
  })

  it.each(['End date', 'Thursday, December 3, 2026'])('a range with times: the start keeps its own turn when %s is pressed', async (name) => {
    const change = jest.fn()
    await show(<IRangePicker label="Sale" showTime={{ format: 'HH:mm' }} defaultValue={[day(9), day(17, 0, 3)]} onChange={change} />)
    await press('Sale')
    const column = await fling('Hour', 9, 12)
    const { onMomentumScrollEnd } = column.props
    if (name === 'End date') await press(name)
    else {
      // The end first, then the start again: the day goes to the end that is active.
      await press('End date')
      await press(name)
    }
    await act(async () => onMomentumScrollEnd(at(13)))
    await tick()
    await press('OK')
    expect(change.mock.calls).toEqual([[[day(12), day(17, 0, 3)]]])
  })

  it('a date with a time: OK takes the row in the band', async () => {
    const change = jest.fn()
    await show(<IDatePicker label="When" showTime={{ format: 'HH:mm' }} defaultValue={day(9)} onChange={change} />)
    await press('When')
    await fling('Hour', 9, 12)
    await press('OK')
    expect(change.mock.calls).toEqual([[day(12), '2026-12-01 12:00']])
  })

  it('a date with a time: Now wins over a column that comes to rest after it', async () => {
    jest.setSystemTime(day(15, 20))
    const change = jest.fn()
    await show(<IDatePicker label="When" showTime={{ format: 'HH:mm' }} defaultValue={day(9)} onChange={change} />)
    await press('When')
    await fling('Hour', 9, 12)
    await press('Now')
    await tick()
    await press('OK')
    expect(change.mock.calls).toEqual([[day(15, 20), '2026-12-01 15:20']])
  })
})

describe('a preset on a blocked day', () => {
  const blocked = (date: Date) => date.getDate() === 20

  it('is not taken', async () => {
    const change = jest.fn()
    const view = await show(<IDatePicker label="Day" disabledDate={blocked} presets={[{ label: 'Bad', value: day(0, 0, 20) }, { label: 'Good', value: day(0, 0, 21) }]} onChange={change} />)
    await press('Day')
    expect(button('Bad')).toBeDisabled()
    await press('Bad')
    expect(change).not.toHaveBeenCalled()
    await press('Good')
    expect(change).toHaveBeenCalledTimes(1)
    await view.rerender(<IRangePicker label="Sale" disabledDate={blocked} presets={[{ label: 'Bad', value: [day(0, 0, 18), day(0, 0, 20)] }, { label: 'Good', value: [day(0, 0, 18), day(0, 0, 21)] }]} onChange={change} />)
    await press('Sale')
    await press('Bad')
    expect(change).toHaveBeenCalledTimes(1)
    await press('Good')
    expect(change).toHaveBeenCalledTimes(2)
  })

  it('with a time is asked for by its day, as in the calendar', async () => {
    const now = new Date()
    const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59)
    const change = jest.fn()
    await show(<IDatePicker label="Day" disabledDate={(date) => date > now} presets={[{ label: 'End of today', value: end }]} onChange={change} />)
    await press('Day')
    await press('End of today')
    expect(change.mock.calls[0][0]).toEqual(end)
  })

  it('of a month is asked for as in the calendar, by its first day', async () => {
    const change = jest.fn()
    await show(<IDatePicker label="Month" picker="month" disabledDate={(date) => date.getDate() !== 1 || date.getMonth() === 10} presets={[{ label: 'Bad', value: new Date(2026, 10, 15) }, { label: 'Good', value: day(0, 0, 15) }]} onChange={change} />)
    await press('Month')
    expect(button('Bad')).toBeDisabled()
    await press('Good')
    expect(change).toHaveBeenCalledTimes(1)
  })
})

describe('IEditableText that gets another record', () => {
  const field = () => screen.getByLabelText('Name')

  it.each(['done', 'fail'] as const)('drops the answer to the save of the old one: %s', async (ends) => {
    const work = later()
    const change = jest.fn()
    const view = await show(<IEditableText label="Name" value="Anna" onSave={() => work.promise} onChange={change} />)
    await press('Edit Name')
    await fireEvent.changeText(field(), 'Anne')
    await press('Save')
    await view.rerender(<IEditableText label="Name" value="Bob" onSave={() => work.promise} onChange={change} />)
    await work[ends]()
    expect(change).not.toHaveBeenCalled()
    expect(screen.getByText('Bob')).toBeTruthy()
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('drops it also while the new one is saved', async () => {
    const works = [later(), later()]
    let turn = 0
    const change = jest.fn()
    const at = (value: string) => <IEditableText label="Name" value={value} onSave={() => works[turn++]!.promise} onChange={change} />
    const view = await show(at('Anna'))
    await press('Edit Name')
    await fireEvent.changeText(field(), 'Anne')
    await press('Save')
    await view.rerender(at('Bob'))
    await press('Edit Name')
    await fireEvent.changeText(field(), 'Bobby')
    await press('Save')
    await works[0]!.done()
    expect(change).not.toHaveBeenCalled()
    await works[1]!.done()
    expect(change.mock.calls).toEqual([['Bobby']])
  })

  it('does not save the text of the old one to the new one', async () => {
    const save = jest.fn()
    const view = await show(<IEditableText label="Name" value="Anna" onSave={save} />)
    await press('Edit Name')
    await fireEvent.changeText(field(), 'Anne')
    await view.rerender(<IEditableText label="Name" value="Bob" onSave={save} />)
    expect(screen.getByText('Bob')).toBeTruthy()
    await tick()
    expect(save).not.toHaveBeenCalled()
  })

  it('goes on when the app comes late with what was saved before', async () => {
    const save = jest.fn()
    const view = await show(<IEditableText label="Name" value="Anna" onSave={save} />)
    await press('Edit Name')
    await fireEvent.changeText(field(), 'Anne')
    await press('Save')
    await press('Edit Name')
    await fireEvent.changeText(field(), 'Annex')
    await view.rerender(<IEditableText label="Name" value="Anne" onSave={save} />)
    await press('Save')
    expect(save.mock.calls).toEqual([['Anne'], ['Annex']])
  })

  it('keeps the edit when the app takes the new text back because the save failed', async () => {
    const work = later()
    const at = (value: string) => <IEditableText label="Name" value={value} onSave={() => work.promise} />
    const view = await show(at('Anna'))
    await press('Edit Name')
    await fireEvent.changeText(field(), 'Anne')
    await press('Save')
    await view.rerender(at('Anne'))
    await view.rerender(at('Anna'))
    await work.fail()
    expect(field()).toHaveDisplayValue('Anne')
    expect(screen.getByRole('alert')).toBeTruthy()
  })

  it('goes on when the app shows the new text before the save has ended', async () => {
    const work = later()
    const change = jest.fn()
    const view = await show(<IEditableText label="Name" value="Anna" onSave={() => work.promise} onChange={change} />)
    await press('Edit Name')
    await fireEvent.changeText(field(), 'Anne')
    await press('Save')
    await view.rerender(<IEditableText label="Name" value="Anne" onSave={() => work.promise} onChange={change} />)
    await work.done()
    expect(change.mock.calls).toEqual([['Anne']])
    expect(screen.getByText('Anne')).toBeTruthy()
  })
})

describe('ICheckboxGroup', () => {
  it('reads null from a server as nothing chosen', async () => {
    const change = jest.fn()
    await show(<ICheckboxGroup label="Days" options={[{ label: 'Monday', value: 'mon' }]} value={null as unknown as string[]} onChange={change} />)
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Monday' }))
    expect(change.mock.calls).toEqual([[['mon']]])
  })
})
