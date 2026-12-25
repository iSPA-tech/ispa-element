import { IDatePicker, IFormItem, IRangePicker, ITimePicker, ITimeRangePicker } from '@ispa-tech/element-react-native'
import { View } from 'react-native'
import { Holds, type GalleryEntry } from '../gallery'

const clock = (hour: number, minute: number) => new Date(2026, 11, 1, hour, minute)
const presets: Array<{ label: string; value: [Date, Date] }> = [
  { label: 'First week of December', value: [new Date(2026, 11, 1), new Date(2026, 11, 7)] },
  { label: 'Holidays', value: [new Date(2026, 11, 24), new Date(2027, 0, 3)] },
]

export const entries: GalleryEntry[] = [
  {
    name: 'Date picker',
    render: () => (
      <Holds first={new Date(2026, 11, 18) as Date | null}>
        {(value, set) => (
          <IFormItem label="Delivery date" help="We do not deliver on Sundays.">
            <IDatePicker value={value} onChange={set} disabledDate={(date) => date.getDay() === 0} />
          </IFormItem>
        )}
      </Holds>
    ),
  },
  {
    name: 'Date and time, and a month',
    render: () => (
      <View style={{ gap: 12 }}>
        <IDatePicker label="Appointment" placeholder="Choose an appointment" showTime={{ format: 'HH:mm', minuteStep: 15 }} format="DD/MM/YYYY HH:mm" />
        <IDatePicker label="Report month" picker="month" defaultValue={new Date(2026, 10, 1)} />
      </View>
    ),
  },
  {
    name: 'Time picker',
    render: () => (
      <IFormItem label="Opening time">
        <ITimePicker format="HH:mm" minuteStep={5} defaultValue={clock(9, 30)} />
      </IFormItem>
    ),
  },
  {
    name: 'Range picker',
    render: () => (
      <IFormItem label="Sale period">
        <IRangePicker defaultValue={[new Date(2026, 11, 7), new Date(2026, 11, 20)]} presets={presets} />
      </IFormItem>
    ),
  },
  {
    name: 'Time range picker',
    render: () => (
      <Holds first={null as [Date | null, Date | null] | null}>
        {(value, set) => (
          <IFormItem label="Lunch break" error={value ? undefined : 'Choose when the shop is closed for lunch.'}>
            <ITimeRangePicker format="HH:mm" minuteStep={15} value={value} onChange={set} />
          </IFormItem>
        )}
      </Holds>
    ),
  },
  { name: 'Disabled', render: () => <IDatePicker label="Invoice date" defaultValue={new Date(2026, 11, 1)} disabled /> },
]
