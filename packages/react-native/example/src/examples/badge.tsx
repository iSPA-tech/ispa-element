import { IBadge } from '@ispa-tech/element-react-native'
import { useState } from 'react'
import { View } from 'react-native'

export default function BadgeExample() {
  const [filtered, setFiltered] = useState(true)

  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
      <IBadge variant="success" dot>
        Paid
      </IBadge>
      <IBadge variant="warning" dot>
        Awaiting delivery
      </IBadge>
      {filtered && (
        <IBadge variant="primary" dismissible onDismiss={() => setFiltered(false)}>
          In stock only
        </IBadge>
      )}
    </View>
  )
}
