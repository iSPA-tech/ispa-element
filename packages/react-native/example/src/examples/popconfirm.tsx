import { IButton, IPopconfirm } from '@ispa-tech/element-react-native'
import { useState } from 'react'

export default function PopconfirmExample() {
  const [removed, setRemoved] = useState(false)

  return (
    <IPopconfirm
      title="Remove this item?"
      description="It leaves the basket. You can add it again."
      okText="Remove"
      danger
      onConfirm={() => setRemoved(true)}
    >
      <IButton danger disabled={removed}>
        {removed ? 'Removed' : 'Remove item'}
      </IButton>
    </IPopconfirm>
  )
}
