import { IButton, ICard, ISkeleton } from '@ispa-tech/element-react-native'
import { useState } from 'react'
import { View } from 'react-native'

export default function SkeletonExample() {
  const [loading, setLoading] = useState(true)

  return (
    <View style={{ gap: 12 }}>
      <ISkeleton loading={loading} avatar lines={2}>
        <ICard title="Linh Tran">Last order: two mugs and a linen apron.</ICard>
      </ISkeleton>
      <IButton onPress={() => setLoading(!loading)}>{loading ? 'Show customer' : 'Load again'}</IButton>
    </View>
  )
}
