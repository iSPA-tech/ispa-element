import { IButton, ICount } from '@ispa-tech/element-react-native'
import { useState } from 'react'
import { View } from 'react-native'

const big = { fontSize: 28, fontWeight: '600' } as const

export default function CountExample() {
  const [orders, setOrders] = useState(1284)

  return (
    <View style={{ alignItems: 'flex-start', gap: 12 }}>
      {/* `countup` runs through the numbers; `odometer` slides each digit. */}
      <ICount value={orders} mode="odometer" style={big} />
      <IButton onPress={() => setOrders(orders + 25)}>New orders</IButton>
    </View>
  )
}
