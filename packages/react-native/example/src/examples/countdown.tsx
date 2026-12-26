import { IAlert, ICountdown } from '@ispa-tech/element-react-native'
import { useState } from 'react'
import { View } from 'react-native'

// In an app this moment comes from the server.
const saleEnds = Date.now() + (2 * 86_400 + 5 * 3_600) * 1000

export default function CountdownExample() {
  const [over, setOver] = useState(false)

  return (
    <View style={{ gap: 12 }}>
      <ICountdown to={saleEnds} label="Sale ends" onFinish={() => setOver(true)} />
      {over && <IAlert variant="info">The sale is over.</IAlert>}
    </View>
  )
}
