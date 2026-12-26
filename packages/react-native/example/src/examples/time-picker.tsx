import { IFormItem, ITimePicker } from '@ispa-tech/element-react-native'
import { useState } from 'react'

export default function TimePickerExample() {
  const [pickup, setPickup] = useState<Date | null>(null)

  return (
    <IFormItem label="Pick-up time">
      <ITimePicker value={pickup} onChange={setPickup} format="HH:mm" minuteStep={15} placeholder="Choose a time" />
    </IFormItem>
  )
}
