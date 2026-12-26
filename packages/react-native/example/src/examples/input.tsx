import { IFormItem, IInput } from '@ispa-tech/element-react-native'
import { useState } from 'react'
import { View } from 'react-native'

export default function InputExample() {
  const [name, setName] = useState('')
  const [query, setQuery] = useState('')

  return (
    <View style={{ gap: 12 }}>
      <IFormItem label="Product name" required>
        <IInput value={name} onChange={setName} allowClear showCount maxLength={40} />
      </IFormItem>
      <IInput type="search" label="Search orders" placeholder="Search orders" value={query} onChange={setQuery} />
    </View>
  )
}
