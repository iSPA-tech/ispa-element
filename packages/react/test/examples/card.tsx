import '@ispa-tech/element-css/tokens.css'
import '@ispa-tech/element-css/card.css'
import { ICard } from '@ispa-tech/element-react'

export default function Example() {
  return (
    <ICard title="Delivery" extra={<a href="#edit">Edit</a>}>
      Leave the parcel with the neighbour.
    </ICard>
  )
}
