import { IFormItem, IInput } from '@ispa-tech/element-react-native'
import { useState } from 'react'

export default function FormItemExample() {
  const [email, setEmail] = useState('')
  const invalid = email !== '' && !email.includes('@')

  return (
    <IFormItem label="E-mail" required help="The receipt is sent here." error={invalid ? 'Enter a full e-mail address.' : undefined}>
      <IInput value={email} onChange={setEmail} placeholder="name@example.com" keyboardType="email-address" autoCapitalize="none" />
    </IFormItem>
  )
}
