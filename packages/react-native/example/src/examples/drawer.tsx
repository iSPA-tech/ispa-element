import { IButton, ICheckboxGroup, IDrawer } from '@ispa-tech/element-react-native'
import { useState } from 'react'

const states = [
  { value: 'new', label: 'New' },
  { value: 'packed', label: 'Packed' },
  { value: 'sent', label: 'Sent' },
]

export default function DrawerExample() {
  const [open, setOpen] = useState(false)
  const [shown, setShown] = useState(['new'])

  return (
    <>
      <IButton onPress={() => setOpen(true)}>Filter orders</IButton>
      {/* From the bottom unless `placement` says `top`, `left` or `right`. */}
      <IDrawer
        open={open}
        title="Filters"
        onClose={() => setOpen(false)}
        footer={
          <IButton block variant="primary" onPress={() => setOpen(false)}>
            Show orders
          </IButton>
        }
      >
        <ICheckboxGroup label="Order state" options={states} value={shown} onChange={setShown} />
      </IDrawer>
    </>
  )
}
