import { IButton, ICheckbox } from '@ispa-tech/element-react-native'
import { useState } from 'react'
import { View } from 'react-native'

export default function CheckboxExample() {
  const [accepted, setAccepted] = useState(false)

  return (
    <View style={{ gap: 12 }}>
      <ICheckbox value={accepted} onChange={setAccepted}>
        I accept the store terms
      </ICheckbox>
      <IButton variant="primary" disabled={!accepted}>
        Place order
      </IButton>
    </View>
  )
}
