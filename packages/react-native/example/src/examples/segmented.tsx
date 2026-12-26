import { ISegmented } from '@ispa-tech/element-react-native'
import { useState } from 'react'

const ranges = [
  { value: 'day', label: 'Day' },
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
]

export default function SegmentedExample() {
  const [range, setRange] = useState<string | number>('week')

  return <ISegmented label="Sales by" options={ranges} value={range} onChange={setRange} />
}
