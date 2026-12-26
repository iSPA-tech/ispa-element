import { IActionBar, IButton, IFormItem, IInput } from '@ispa-tech/element-react-native'
import { useState } from 'react'
import { View } from 'react-native'

export default function ActionBarExample() {
  const [saved, setSaved] = useState('Stoneware mug')
  const [name, setName] = useState(saved)

  return (
    <View style={{ gap: 12 }}>
      <IFormItem label="Product name">
        <IInput value={name} onChange={setName} />
      </IFormItem>
      <IActionBar
        open={name !== saved}
        actions={
          <>
            <IButton variant="ghost" onPress={() => setName(saved)}>
              Discard
            </IButton>
            <IButton variant="primary" onPress={() => setSaved(name)}>
              Save
            </IButton>
          </>
        }
      />
    </View>
  )
}
