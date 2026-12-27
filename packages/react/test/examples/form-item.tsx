import '@ispa-tech/element-css/tokens.css'
import '@ispa-tech/element-css/form-item.css'
import '@ispa-tech/element-css/input.css'
import { IFormItem, IInput } from '@ispa-tech/element-react'

export default function Example() {
  return (
    <IFormItem label="Name" help="As on the card" required>
      <IInput />
    </IFormItem>
  )
}
