import { IFormItem, ISelect } from '@ispa-tech/element-react-native'
import { useState } from 'react'
import { View } from 'react-native'

const cities = [
  { value: 'hn', label: 'Hanoi' },
  { value: 'hp', label: 'Hai Phong' },
  { value: 'dn', label: 'Da Nang' },
  { value: 'hcm', label: 'Ho Chi Minh City' },
]

export default function SelectExample() {
  // `null`, not `undefined`, for no choice: `undefined` lets the select keep the value itself.
  const [warehouse, setWarehouse] = useState<string | null>(null)
  const [areas, setAreas] = useState(['hn'])

  return (
    <View style={{ gap: 12 }}>
      <IFormItem label="Ship from">
        <ISelect options={cities} value={warehouse} onChange={(city) => setWarehouse(city ?? null)} allowClear />
      </IFormItem>
      <IFormItem label="Delivery areas">
        <ISelect multiple showSearch options={cities} value={areas} onChange={setAreas} />
      </IFormItem>
    </View>
  )
}
