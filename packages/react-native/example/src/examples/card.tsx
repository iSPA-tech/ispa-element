import { IButton, ICard } from '@ispa-tech/element-react-native'
import { useState } from 'react'

export default function CardExample() {
  const [loading, setLoading] = useState(false)

  const refresh = () => {
    setLoading(true)
    setTimeout(() => setLoading(false), 1200)
  }

  return (
    <ICard
      title="Delivery address"
      extra={
        <IButton size="sm" variant="link" onPress={refresh}>
          Refresh
        </IButton>
      }
      loading={loading}
    >
      12 Hang Bac Street, Hanoi. Leave the parcel with the guard.
    </ICard>
  )
}
