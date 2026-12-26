import { IFormItem, ITimeRangePicker } from '@ispa-tech/element-react-native'
import { useState } from 'react'

export default function TimeRangePickerExample() {
  // Only the time of day of the two dates counts.
  const [hours, setHours] = useState<[Date, Date] | null>([new Date(2026, 0, 1, 8, 30), new Date(2026, 0, 1, 18, 0)])

  return (
    <IFormItem label="Opening hours" error={hours ? undefined : 'Choose when the shop is open.'}>
      <ITimeRangePicker value={hours} onChange={setHours} format="HH:mm" minuteStep={15} />
    </IFormItem>
  )
}
