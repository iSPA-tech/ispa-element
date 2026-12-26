import { IFormItem, IInputNumber } from '@ispa-tech/element-react-native'
import { useState } from 'react'

export default function InputNumberExample() {
  const [quantity, setQuantity] = useState<number | null>(1)

  return (
    <IFormItem label="Quantity" help="At most 20 for one order.">
      <IInputNumber value={quantity} onChange={setQuantity} min={1} max={20} />
    </IFormItem>
  )
}
