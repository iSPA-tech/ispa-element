import { IDatePicker, IFormItem } from '@ispa-tech/element-react-native'
import { useState } from 'react'

const isSunday = (date: Date) => date.getDay() === 0

export default function DatePickerExample() {
  const [delivery, setDelivery] = useState<Date | null>(null)

  return (
    <IFormItem label="Delivery date" help="We do not deliver on Sundays.">
      <IDatePicker value={delivery} onChange={setDelivery} format="DD/MM/YYYY" placeholder="Choose a date" disabledDate={isSunday} />
    </IFormItem>
  )
}
