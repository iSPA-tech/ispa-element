import { IFormItem, ISlider } from '@ispa-tech/element-react-native'
import { useState } from 'react'

const percent = (value: number) => `${value}%`

export default function SliderExample() {
  const [discount, setDiscount] = useState(20)

  return (
    <IFormItem label={`Discount: ${discount}%`}>
      <ISlider value={discount} onChange={setDiscount} max={50} step={5} format={percent} />
    </IFormItem>
  )
}
