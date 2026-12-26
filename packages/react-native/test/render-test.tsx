import { act, render } from '@testing-library/react-native'
import { useState, type ReactElement } from 'react'
import { View } from 'react-native'
import {
  IAvatar, IBadge, IBadgeCount, IButton, ICheckbox, ICopyButton, ICount, ICountdown, IDatePicker, IDivider, IEditableText, IIcon, IInput, IInputNumber, IPagination,
  IProgress, IQrCode, IRadio, IRate, ISkeleton, ISlider, ISpin, IStatistic, ISwitch, ITable, ITag, ITextarea, ITimePicker, IToggleButton, icons,
} from '../src'

// Every component reads the theme and the texts when it is drawn, so the reads tell whether it was drawn.
let mockReads = 0
jest.mock('../src/config', () => {
  const real = jest.requireActual('../src/config')
  return { ...real, useIspaConfig: () => (mockReads++, real.useIspaConfig()) }
})

const press = () => {}
const later = async () => {}
const day = new Date(2030, 0, 1, 8)

const drawings: Record<string, () => ReactElement> = {
  IAvatar: () => <IAvatar alt="Lan Tran">LT</IAvatar>,
  IBadge: () => <IBadge>Paid</IBadge>,
  IBadgeCount: () => <IBadgeCount count={3} />,
  IButton: () => <IButton onPress={press}>Save</IButton>,
  ICheckbox: () => <ICheckbox value onChange={press}>Agree</ICheckbox>,
  ICopyButton: () => <ICopyButton value="A1" onCopy={later} />,
  ICount: () => <ICount value={12} />,
  ICountdown: () => <ICountdown to={day} />,
  IDatePicker: () => <IDatePicker label="Day" value={day} onChange={press} />,
  IDivider: () => <IDivider>Or</IDivider>,
  IEditableText: () => <IEditableText label="Name" value="Name" onSave={later} />,
  IIcon: () => <IIcon icon={icons.check} />,
  IInput: () => <IInput label="Name" value="Lan" onChange={press} />,
  IInputNumber: () => <IInputNumber label="Count" value={2} onChange={press} />,
  IPagination: () => <IPagination total={90} current={2} onChange={press} />,
  IProgress: () => <IProgress percent={40} />,
  IQrCode: () => <IQrCode value="A1" label="Code" />,
  IRadio: () => <IRadio checked onChange={press}>One</IRadio>,
  IRate: () => <IRate value={3} onChange={press} />,
  ISkeleton: () => <ISkeleton />,
  ISlider: () => <ISlider label="Far" value={3} onChange={press} />,
  ISpin: () => <ISpin />,
  IStatistic: () => <IStatistic title="Orders" value={12} />,
  ISwitch: () => <ISwitch label="On" value onChange={press} />,
  ITag: () => <ITag>New</ITag>,
  ITextarea: () => <ITextarea label="Note" value="A" onChange={press} />,
  ITimePicker: () => <ITimePicker label="Time" value={day} onChange={press} />,
  IToggleButton: () => <IToggleButton label="Save" pressed onChange={press} />,
}

/** What drawing the page again costs in reads of the config. */
async function readsAgain(draw: () => ReactElement) {
  let again = () => {}
  const Page = () => {
    const [, set] = useState(0)
    again = () => set((n) => n + 1)
    return <View>{draw()}</View>
  }
  const view = await render(<Page />)
  await act(async () => {})
  const first = mockReads
  await act(async () => again())
  const reads = mockReads - first
  await view.unmount()
  return { first, reads }
}

describe('drawing the page again', () => {
  beforeEach(() => void (mockReads = 0))

  it.each(Object.keys(drawings))('leaves an %s alone when it is given the same', async (name) => {
    const { first, reads } = await readsAgain(drawings[name]!)
    expect(first).toBeGreaterThan(0)
    expect(reads).toBe(0)
  })

  it('still draws what is given something else', async () => {
    let n = 0
    expect((await readsAgain(() => <IBadge>{n++}</IBadge>)).reads).toBeGreaterThan(0)
  })
})

describe('drawing a table', () => {
  beforeEach(() => void (mockReads = 0))

  it('reads the config once for a row, however many columns it has', async () => {
    const columns = Array.from({ length: 6 }, (_, i) => ({ key: `${i}`, title: `Column ${i}`, dataIndex: 'name' }))
    const rows = Array.from({ length: 50 }, (_, i) => ({ name: `Row ${i}` }))
    const view = await render(<ITable layout="table" columns={columns} dataSource={rows} rowKey="name" pagination={false} />)
    // The table itself and the block that shows the loading ring read it too.
    expect(mockReads).toBeLessThan(rows.length + 10)
    await view.unmount()
  })
})
