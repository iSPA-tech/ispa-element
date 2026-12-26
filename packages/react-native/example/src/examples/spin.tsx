import { IButton, ICard, ISpin } from '@ispa-tech/element-react-native'
import { useState } from 'react'
import { View } from 'react-native'

export default function SpinExample() {
  const [updating, setUpdating] = useState(true)

  return (
    <View style={{ gap: 12 }}>
      {/* Without children the ring stands alone. */}
      <ISpin spinning={updating}>
        <ICard title="Price list">{'Coffee beans, 500 g\nGreen tea, 100 g\nHoney, 350 ml'}</ICard>
      </ISpin>
      <IButton onPress={() => setUpdating(!updating)}>{updating ? 'Stop' : 'Update prices'}</IButton>
    </View>
  )
}
