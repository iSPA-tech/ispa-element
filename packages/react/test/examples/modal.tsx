import '@ispa-tech/element-css/tokens.css'
import '@ispa-tech/element-css/button.css'
import '@ispa-tech/element-css/modal.css'
import { IModal } from '@ispa-tech/element-react'
import { useState } from 'react'

export default function Example() {
  const [open, setOpen] = useState(true)
  return (
    <IModal open={open} title="Rename the tag" okText="Save" onOk={() => setOpen(false)} onClose={() => setOpen(false)}>
      <p>The new name is shown at once.</p>
    </IModal>
  )
}
