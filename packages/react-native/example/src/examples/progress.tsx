import { IButton, IProgress } from '@ispa-tech/element-react-native'
import { useState } from 'react'
import { View } from 'react-native'

export default function ProgressExample() {
  const [packed, setPacked] = useState(2)
  const percent = (packed / 5) * 100

  return (
    <View style={{ alignItems: 'flex-start', gap: 12 }}>
      <IProgress percent={percent} label="Items packed" style={{ alignSelf: 'stretch' }} />
      {/* `type="circle"` draws a ring. */}
      <IProgress percent={percent} type="circle" size="small" label="Items packed" />
      <IButton disabled={packed === 5} onPress={() => setPacked(packed + 1)}>
        Pack next item
      </IButton>
    </View>
  )
}
