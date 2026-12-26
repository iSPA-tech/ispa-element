import { IAlert, IButton } from '@ispa-tech/element-react-native'
import { useState } from 'react'
import { View } from 'react-native'

export default function AlertExample() {
  const [restocked, setRestocked] = useState(false)

  return (
    <View style={{ gap: 12 }}>
      {restocked ? (
        <IAlert variant="success" dismissible>
          The restock order was sent to the supplier.
        </IAlert>
      ) : (
        <IAlert
          variant="warning"
          title="Low stock"
          action={
            <IButton size="sm" onPress={() => setRestocked(true)}>
              Restock
            </IButton>
          }
        >
          Three products are almost sold out.
        </IAlert>
      )}
    </View>
  )
}
