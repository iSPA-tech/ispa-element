import { IFormItem, IRangePicker } from '@ispa-tech/element-react-native'
import { useState } from 'react'

const presets: Array<{ label: string; value: [Date, Date] }> = [
  { label: 'First week of December', value: [new Date(2026, 11, 1), new Date(2026, 11, 7)] },
  { label: 'Holidays', value: [new Date(2026, 11, 24), new Date(2027, 0, 3)] },
]

export default function RangePickerExample() {
  const [period, setPeriod] = useState<[Date, Date] | null>(null)

  return (
    <IFormItem label="Sale period">
      <IRangePicker value={period} onChange={setPeriod} presets={presets} format="DD/MM/YYYY" />
    </IFormItem>
  )
}
