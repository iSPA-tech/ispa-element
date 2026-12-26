import { IStatTile } from '@ispa-tech/element-react-native'
import { useState } from 'react'
import { View } from 'react-native'

const week = [4, 6, 5, 9, 8, 12, 14]

export default function StatTileExample() {
  const [details, setDetails] = useState(false)

  return (
    <View style={{ gap: 12 }}>
      <IStatTile
        label="Revenue this month"
        value={12840}
        format="currency"
        currency="USD"
        previous={11200}
        spark={week}
        description={details ? '312 orders, $41 on average' : 'Press for details'}
        onPress={() => setDetails(!details)}
      />
      {/* `reverse`: here an increase is bad news. */}
      <IStatTile label="Orders waiting" value={14} delta={8} reverse tone="warning" badge="Ship today" />
    </View>
  )
}
