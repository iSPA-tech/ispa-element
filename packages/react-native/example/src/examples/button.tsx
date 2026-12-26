import { IButton, icons, IIcon } from '@ispa-tech/element-react-native'
import { useState } from 'react'
import { View } from 'react-native'

export default function ButtonExample() {
  const [saving, setSaving] = useState(false)

  const save = () => {
    setSaving(true)
    // Call your API here.
    setTimeout(() => setSaving(false), 1200)
  }

  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      <IButton variant="primary" icon={<IIcon icon={icons.plus} />} loading={saving} onPress={save}>
        Add product
      </IButton>
      <IButton danger>Delete</IButton>
    </View>
  )
}
