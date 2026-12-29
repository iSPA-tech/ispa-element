import '@ispa-tech/element-css/tokens.css'
import '@ispa-tech/element-css/drawer.css'
import { IDrawer } from '@ispa-tech/element-react'
import { useState } from 'react'

export default function Example() {
  const [open, setOpen] = useState(true)
  return (
    <IDrawer open={open} title="Edit post" width={480} onClose={() => setOpen(false)}>
      <p>The page behind waits.</p>
    </IDrawer>
  )
}
