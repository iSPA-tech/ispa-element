import { act, fireEvent, screen } from '@testing-library/react-native'
import { useState } from 'react'
import { Platform, StyleSheet } from 'react-native'
import { IEditableText } from '../src/components/i-editable-text'
import { IFormItem } from '../src/components/i-form-item'
import { IInputNumber } from '../src/components/i-input-number'
import { ISelect } from '../src/components/i-select'
import { ITextarea } from '../src/components/i-textarea'
import { expectAccessible, show } from './harness'

const cities = [
  { label: 'North', options: [{ value: 'hn', label: 'Hanoi' }, { value: 'hp', label: 'Hai Phong', disabled: true }] },
  { label: 'Central', options: [{ value: 'dn', label: 'Đà Nẵng', description: 'Warehouse 2' }] },
]

afterEach(() => jest.useRealTimers())

describe('selected text', () => {
  it('can be read on Android, which paints the selection colour as it is', async () => {
    const system = jest.replaceProperty(Platform, 'OS', 'android')
    await show(<ITextarea defaultValue="Hello" aria-label="Note" />)
    expect(screen.getByDisplayValue('Hello').props.selectionColor).toMatch(/^#[0-9a-f]{6}47$/i)
    system.restore()
  })
})

describe('IEditableText', () => {
  it('saves a changed text, keeps the field open on an error, and cancels', async () => {
    const save = jest.fn().mockResolvedValueOnce('Name taken').mockResolvedValue(undefined)
    const change = jest.fn()
    await show(<IEditableText value="Old" label="Name" onSave={save} onChange={change} />)
    await fireEvent.press(screen.getByRole('button', { name: 'Edit Name' }))
    await fireEvent.changeText(screen.getByLabelText('Name'), '  New ')
    await act(async () => fireEvent.press(screen.getByRole('button', { name: 'Save' })))
    expect(save).toHaveBeenLastCalledWith('New')
    expect(screen.getByRole('alert')).toHaveTextContent('Name taken')
    expect(screen.getByLabelText('Name')).toHaveDisplayValue('  New ')
    await act(async () => fireEvent.press(screen.getByRole('button', { name: 'Save' })))
    expect(change).toHaveBeenCalledWith('New')
    expect(screen.getByText('New')).toBeTruthy()
    await fireEvent.press(screen.getByRole('button', { name: 'Edit Name' }))
    await fireEvent.changeText(screen.getByLabelText('Name'), 'Other')
    await fireEvent.press(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.getByText('New')).toBeTruthy()
    expect(save).toHaveBeenCalledTimes(2)
  })

  it('saves when the field is left, but not for a press on Cancel', async () => {
    jest.useFakeTimers()
    const save = jest.fn()
    await show(<IEditableText defaultValue="Old" label="Name" onSave={save} />)
    await fireEvent.press(screen.getByRole('button', { name: 'Edit Name' }))
    await fireEvent.changeText(screen.getByLabelText('Name'), 'New')
    await fireEvent(screen.getByLabelText('Name'), 'blur')
    await fireEvent(screen.getByRole('button', { name: 'Cancel' }), 'pressIn')
    await act(async () => jest.advanceTimersByTime(200))
    expect(save).not.toHaveBeenCalled()
    await fireEvent(screen.getByRole('button', { name: 'Cancel' }), 'pressOut')
    await fireEvent(screen.getByLabelText('Name'), 'blur')
    await act(async () => jest.advanceTimersByTime(200))
    expect(save).toHaveBeenLastCalledWith('New')
  })

  it('refuses an empty text', async () => {
    await show(<IEditableText defaultValue="Old" label="Name" />)
    await fireEvent.press(screen.getByRole('button', { name: 'Edit Name' }))
    await fireEvent.changeText(screen.getByLabelText('Name'), ' ')
    await fireEvent(screen.getByLabelText('Name'), 'submitEditing')
    expect(screen.getByRole('alert')).toHaveTextContent('This field cannot be empty')
  })

  it('is readable', async () => {
    await expectAccessible(
      <>
        <IEditableText value="Title" label="Title" />
        <IEditableText value="" label="Note" placeholder="Add a note" error="Not saved" />
        <IEditableText value="Fixed" label="Code" readOnly />
      </>,
    )
  })
})

describe('IInputNumber', () => {
  it('reports numbers in range while typing and settles the rest on leaving', async () => {
    const change = jest.fn()
    await show(<IInputNumber label="Count" min={10} max={20} onChange={change} />)
    const input = screen.getByLabelText('Count')
    await fireEvent(input, 'focus')
    await fireEvent.changeText(input, '1')
    expect(change).not.toHaveBeenCalled()
    expect(input).toHaveDisplayValue('1')
    await fireEvent.changeText(input, '12,5')
    expect(change).toHaveBeenLastCalledWith(12.5)
    expect(input).toHaveDisplayValue('12,5')
    await fireEvent.changeText(input, '99')
    await fireEvent(input, 'blur')
    expect(change).toHaveBeenLastCalledWith(20)
    expect(input).toHaveDisplayValue('20')
  })

  it('steps within the limits, by button, by screen reader and while held', async () => {
    jest.useFakeTimers()
    const change = jest.fn()
    await show(<IInputNumber label="Count" defaultValue={0.1} step={0.2} max={1} onChange={change} />)
    await fireEvent.press(screen.getByRole('button', { name: 'Increase' }))
    expect(change).toHaveBeenLastCalledWith(0.3)
    await fireEvent(screen.getByLabelText('Count'), 'accessibilityAction', { nativeEvent: { actionName: 'decrement' } })
    expect(change).toHaveBeenLastCalledWith(0.1)
    await fireEvent(screen.getByRole('button', { name: 'Increase' }), 'longPress')
    for (let i = 0; i < 10; i++) await act(async () => jest.advanceTimersByTime(100))
    expect(change).toHaveBeenLastCalledWith(1)
    expect(screen.getByRole('button', { name: 'Increase' })).toBeDisabled()
  })

  it('takes a new value of the app and shows it formatted', async () => {
    const format = (text: string) => `${text} kg`
    const view = await show(<IInputNumber label="Weight" value={2} formatter={format} />)
    expect(screen.getByLabelText('Weight')).toHaveDisplayValue('2 kg')
    await view.rerender(<IInputNumber label="Weight" value={5} formatter={format} />)
    expect(screen.getByLabelText('Weight')).toHaveDisplayValue('5 kg')
    await fireEvent(screen.getByLabelText('Weight'), 'focus')
    expect(screen.getByLabelText('Weight')).toHaveDisplayValue('5')
  })

  it('keeps the room of the number when a unit stands beside it', async () => {
    const room = async (unit?: string) => {
      const view = await show(<IInputNumber label="Weight" defaultValue={100} addonBefore={unit} addonAfter={unit} />)
      const { width, flexGrow, flexShrink } = StyleSheet.flatten(screen.getByLabelText('Weight').parent?.props.style)
      await view.unmount()
      return { width, flexGrow, flexShrink }
    }
    expect(await room('kg')).toEqual(await room())
    // The test setup of React Native has text twice as large.
    expect(await room()).toEqual({ width: 48 * 2 + 2 * 16 * 5.25, flexGrow: 1, flexShrink: 1 })
  })

  it('is readable', async () => {
    await expectAccessible(
      <>
        <IInputNumber label="A" defaultValue={2} addonBefore="$" addonAfter="kg" />
        <IInputNumber label="B" value={48} disabled />
        <IInputNumber label="C" placeholder="0" controls={false} status="error" />
      </>,
    )
  })
})

describe('ISelect', () => {
  it('chooses one value in a sheet, and searches without accents', async () => {
    const change = jest.fn()
    await show(
      <IFormItem label="City">
        <ISelect options={cities} showSearch allowClear onChange={change} placeholder="Choose" />
      </IFormItem>,
    )
    await fireEvent.press(screen.getByRole('button', { name: 'City' }))
    expect(screen.getByRole('radio', { name: 'Hai Phong' })).toBeDisabled()
    await fireEvent.changeText(screen.getByLabelText('Search'), 'da nang')
    expect(screen.queryByRole('radio', { name: 'Hanoi' })).toBeNull()
    expect(screen.queryByText('North')).toBeNull()
    await fireEvent.press(screen.getByRole('radio', { name: 'Đà Nẵng, Warehouse 2' }))
    expect(change).toHaveBeenLastCalledWith('dn', expect.objectContaining({ label: 'Đà Nẵng' }))
    expect(screen.getByRole('button', { name: 'City' })).toHaveAccessibilityValue({ text: 'Đà Nẵng' })
    await fireEvent.press(screen.getAllByRole('button', { name: 'Clear' })[0]!)
    expect(change).toHaveBeenLastCalledWith(undefined, undefined)
  })

  it('is empty after Clear when the app keeps the value and stores the undefined it is given', async () => {
    function City() {
      const [city, setCity] = useState<string>()
      return <ISelect options={cities} allowClear value={city} onChange={setCity} placeholder="Choose" label="City" />
    }
    await show(<City />)
    await fireEvent.press(screen.getByRole('button', { name: 'City' }))
    await fireEvent.press(screen.getByRole('radio', { name: 'Hanoi' }))
    expect(screen.getByRole('button', { name: 'City' })).toHaveAccessibilityValue({ text: 'Hanoi' })
    await fireEvent.press(screen.getAllByRole('button', { name: 'Clear' })[0]!)
    // The list may still be on its way out, so the field says it and not the texts on the screen.
    expect(screen.getByRole('button', { name: 'City' })).toHaveAccessibilityValue({ text: 'Choose' })
    expect(screen.getByText('Choose')).toBeOnTheScreen()
  })

  it('keeps the list open for several values, and their labels when the options change', async () => {
    const change = jest.fn()
    const view = await show(<ISelect multiple label="Areas" options={cities} onChange={change} />)
    await fireEvent.press(screen.getByRole('button', { name: 'Areas' }))
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Hanoi' }))
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Đà Nẵng, Warehouse 2' }))
    expect(change.mock.calls.at(-1)![0]).toEqual(['hn', 'dn'])
    await view.rerender(<ISelect multiple label="Areas" options={[]} onChange={change} />)
    expect(screen.getByText('No data')).toBeTruthy()
    await fireEvent.press(screen.getByRole('button', { name: 'Done' }))
    expect(screen.getByRole('button', { name: 'Areas' })).toHaveAccessibilityValue({ text: 'Hanoi, Đà Nẵng' })
  })

  it('is readable', async () => {
    await expectAccessible(
      <>
        <ISelect label="A" options={cities} defaultValue="hn" allowClear />
        <ISelect label="B" placeholder="Choose" options={cities} status="error" />
        <ISelect multiple label="C" options={cities} value={['hn', 'dn']} maxTagCount={1} disabled />
        <ISelect label="D" loading />
      </>,
    )
  })
})

describe('ITextarea', () => {
  it('counts, reports and reads its form item', async () => {
    const change = jest.fn()
    await show(
      <IFormItem label="Note" error="Too short">
        <ITextarea showCount maxLength={20} onChange={change} />
      </IFormItem>,
    )
    await fireEvent.changeText(screen.getByLabelText('Note'), 'Đã gửi')
    expect(change).toHaveBeenLastCalledWith('Đã gửi')
    expect(screen.getByText('6 / 20')).toBeTruthy()
    expect(screen.getByLabelText('Note').props.accessibilityHint).toBe('Too short')
  })

  it('is readable', async () => {
    await expectAccessible(
      <>
        <ITextarea label="A" placeholder="Note" showCount />
        <ITextarea label="B" defaultValue="Closed" disabled />
      </>,
    )
  })
})
