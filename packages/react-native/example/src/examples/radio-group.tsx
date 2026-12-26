import { IRadioGroup } from '@ispa-tech/element-react-native'
import { useState } from 'react'

const delivery = [
  { value: 'standard', label: 'Standard delivery', description: 'Three to five working days', extra: '$4' },
  { value: 'express', label: 'Express delivery', description: 'The next working day', extra: '$12' },
]

export default function RadioGroupExample() {
  const [method, setMethod] = useState('standard')

  // Without `look` these are plain dots; `look="button"` joins them into segments.
  return <IRadioGroup label="Delivery" look="card" options={delivery} value={method} onChange={setMethod} />
}
