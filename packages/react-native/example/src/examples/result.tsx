import { IButton, IResult } from '@ispa-tech/element-react-native'
import { useState } from 'react'

export default function ResultExample() {
  const [paid, setPaid] = useState(false)

  return (
    <IResult
      status={paid ? 'success' : 'error'}
      title={paid ? 'Payment received' : 'Payment failed'}
      subTitle={paid ? 'Order 2041 will be packed today.' : 'The card was declined. No money was taken.'}
      extra={
        <IButton variant="primary" onPress={() => setPaid(!paid)}>
          {paid ? 'New sale' : 'Try again'}
        </IButton>
      }
    />
  )
}
