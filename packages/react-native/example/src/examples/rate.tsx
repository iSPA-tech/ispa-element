import { IFormItem, IRate } from '@ispa-tech/element-react-native'
import { useState } from 'react'

export default function RateExample() {
  const [score, setScore] = useState(0)

  return (
    <IFormItem label="Rate your order" help={score ? `You gave ${score} out of 5.` : 'Press a star.'}>
      <IRate value={score} onChange={setScore} allowHalf />
    </IFormItem>
  )
}
