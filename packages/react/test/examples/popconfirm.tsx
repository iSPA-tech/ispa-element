import '@ispa-tech/element-css/tokens.css'
import '@ispa-tech/element-css/button.css'
import '@ispa-tech/element-css/popconfirm.css'
import { IButton, IPopconfirm } from '@ispa-tech/element-react'
import { useState } from 'react'

export default function Example() {
  const [deleted, setDeleted] = useState(false)
  // OK is busy until the promise settles; a rejection keeps the question open.
  const remove = async () => setDeleted(true)
  return (
    <IPopconfirm title="Delete this tag?" okText="Delete" danger onConfirm={remove}>
      <IButton danger>{deleted ? 'Deleted' : 'Delete'}</IButton>
    </IPopconfirm>
  )
}
