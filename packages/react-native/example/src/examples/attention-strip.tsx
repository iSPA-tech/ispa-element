import { IAttentionStrip } from '@ispa-tech/element-react-native'
import { useState } from 'react'

export default function AttentionStripExample() {
  const [waiting, setWaiting] = useState(4)
  const [paymentsReady, setPaymentsReady] = useState(false)

  return (
    <IAttentionStrip
      title="Needs attention"
      items={[
        { key: 'orders', count: waiting, label: 'Orders to pack', action: 'Pack one', onAction: () => setWaiting(waiting - 1) },
        {
          key: 'payments',
          count: !paymentsReady,
          label: 'Card payments are not set up',
          tone: 'danger',
          primary: true,
          action: 'Set up',
          onAction: () => setPaymentsReady(true),
        },
      ]}
    />
  )
}
