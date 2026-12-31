import { act, fireEvent, screen } from '@testing-library/react-native'
import { useState } from 'react'
import { AppState } from 'react-native'
import { IButton } from '../src/components/i-button'
import { ICheckbox } from '../src/components/i-checkbox'
import { IEditableText } from '../src/components/i-editable-text'
import { IFormItem } from '../src/components/i-form-item'
import { IInput } from '../src/components/i-input'
import { IInputNumber } from '../src/components/i-input-number'
import { IPopconfirm } from '../src/components/i-popconfirm'
import { ISelect } from '../src/components/i-select'
import { show } from './harness'

// Forms, a search on a server and the life of an app around the controls.

const tick = (ms = 1000) => act(async () => void jest.advanceTimersByTime(ms))

beforeEach(() => jest.useFakeTimers())
afterEach(() => {
  jest.useRealTimers()
  jest.restoreAllMocks()
})

it('a rule of the app sees 0 and false as they are, and its message goes with the value', async () => {
  const send = jest.fn()
  function Page() {
    const [seats, setSeats] = useState<number | null>(0)
    const [agreed, setAgreed] = useState(false)
    return (
      <>
        <IFormItem label="Seats" error={seats === null ? 'Seats missing' : undefined}>
          <IInputNumber value={seats} onChange={setSeats} />
        </IFormItem>
        <IFormItem error={agreed ? undefined : 'Agree missing'}>
          <ICheckbox value={agreed} onChange={setAgreed}>I agree</ICheckbox>
        </IFormItem>
        <IButton onPress={() => send({ seats, agreed })}>Send</IButton>
      </>
    )
  }
  await show(<Page />)
  expect(screen.queryByText('Seats missing')).toBeNull()
  expect(screen.getByText('Agree missing')).toBeTruthy()
  await fireEvent.press(screen.getByRole('checkbox'))
  expect(screen.queryByText('Agree missing')).toBeNull()
  await fireEvent.press(screen.getByRole('button', { name: 'Send' }))
  expect(send.mock.calls).toEqual([[{ seats: 0, agreed: true }]])
})

it('a number with a minus is reported when it is one', async () => {
  const heard = jest.fn()
  function Page() {
    const [value, setValue] = useState<number | null>(2)
    return <IInputNumber label="Degrees" value={value} onChange={(next) => (heard(next), setValue(next))} />
  }
  await show(<Page />)
  const field = () => screen.getByLabelText('Degrees')
  await fireEvent(field(), 'focus')
  for (const text of ['-', '-0', '-0,', '-0,5']) {
    await fireEvent.changeText(field(), text)
    expect(field().props.value).toBe(text)
  }
  expect(heard.mock.calls.at(-1)).toEqual([-0.5])
})

it('a chosen option that a late list does not have stays, and no row is chosen by itself', async () => {
  const change = jest.fn()
  const at = (names: string[]) => (
    <ISelect label="Reader" value="bob" showSearch filterOption={false} onSearch={() => {}} options={names.map((name) => ({ value: name.toLowerCase(), label: name }))} onChange={change} />
  )
  const view = await show(at(['Anna', 'An']))
  await fireEvent.press(screen.getByRole('button', { name: /Reader/ }))
  await tick()
  await view.rerender(at(['Binh', 'Bao']))
  await view.rerender(at([]))
  await tick()
  expect(change).not.toHaveBeenCalled()
})

it('an app in the background saves nothing and keeps the edit', async () => {
  const save = jest.fn()
  await show(<IEditableText label="Name" value="Anna" onSave={save} />)
  await fireEvent.press(screen.getByRole('button', { name: 'Edit Name' }))
  await fireEvent.changeText(screen.getByLabelText('Name'), 'Anne')
  const was = AppState.currentState
  Object.assign(AppState, { currentState: 'background' })
  await fireEvent(screen.getByLabelText('Name'), 'blur')
  await tick()
  Object.assign(AppState, { currentState: was })
  expect(save).not.toHaveBeenCalled()
  expect(screen.getByLabelText('Name')).toHaveDisplayValue('Anne')
})

it('a page that renders again while a question is answered keeps the question, and what was typed beside it', async () => {
  let done!: () => void
  const confirm = jest.fn(() => new Promise<void>((resolve) => (done = resolve)))
  const at = (n: number) => (
    <>
      <IInput label="Name" defaultValue="" />
      <IPopconfirm title={`Send ${n}?`} onConfirm={confirm}>
        <IButton>Open</IButton>
      </IPopconfirm>
    </>
  )
  const view = await show(at(1))
  await fireEvent.changeText(screen.getByLabelText('Name'), 'Nguyễn')
  await fireEvent.press(screen.getByRole('button', { name: 'Open' }))
  await tick()
  await fireEvent.press(screen.getByRole('button', { name: 'OK' }))
  await view.rerender(at(2))
  expect(screen.getByRole('button', { name: 'OK' })).toBeBusy()
  await act(async () => done())
  await tick()
  expect(screen.queryByText('Send 2?')).toBeNull()
  expect(confirm).toHaveBeenCalledTimes(1)
  expect(screen.getByLabelText('Name')).toHaveDisplayValue('Nguyễn')
})
