import '@ispa-tech/element-css/tokens.css'
import '@ispa-tech/element-css/button.css'
import '@ispa-tech/element-css/empty.css'
import { IButton, IEmpty } from '@ispa-tech/element-react'

export default function Example() {
  return <IEmpty title="No orders yet" description="New orders show up here." action={<IButton variant="primary">Create an order</IButton>} />
}
