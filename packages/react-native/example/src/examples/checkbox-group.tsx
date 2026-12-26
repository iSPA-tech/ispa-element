import { ICheckboxGroup } from '@ispa-tech/element-react-native'
import { useState } from 'react'

const channels = [
  { value: 'email', label: 'E-mail' },
  { value: 'sms', label: 'SMS' },
  { value: 'push', label: 'App notification' },
]

export default function CheckboxGroupExample() {
  const [chosen, setChosen] = useState(['email'])

  return <ICheckboxGroup label="Tell the customer by" options={channels} value={chosen} onChange={setChosen} />
}
