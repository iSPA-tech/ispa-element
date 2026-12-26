import { IBadgeCount, IButton } from '@ispa-tech/element-react-native'
import { useState } from 'react'
import { View } from 'react-native'

export default function BadgeCountExample() {
  const [unread, setUnread] = useState(5)

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 24 }}>
      <IBadgeCount count={unread} label={`${unread} new orders`}>
        <IButton onPress={() => setUnread(0)}>Orders</IButton>
      </IBadgeCount>
      <IBadgeCount status="success" text="Shop open" />
    </View>
  )
}
