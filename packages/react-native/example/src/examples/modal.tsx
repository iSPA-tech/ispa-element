import { IButton, IModal } from '@ispa-tech/element-react-native'
import { useState } from 'react'

export default function ModalExample() {
  const [asking, setAsking] = useState(false)
  const [cancelled, setCancelled] = useState(false)

  // While this promise runs, the OK button is busy.
  const cancelOrder = async () => {
    await new Promise((done) => setTimeout(done, 1000))
    setCancelled(true)
    setAsking(false)
  }

  return (
    <>
      <IButton danger disabled={cancelled} onPress={() => setAsking(true)}>
        {cancelled ? 'Order cancelled' : 'Cancel order'}
      </IButton>
      <IModal
        open={asking}
        title="Cancel order #2041?"
        okText="Cancel order"
        cancelText="Keep it"
        onOk={cancelOrder}
        onClose={() => setAsking(false)}
      >
        The customer gets the money back within three days.
      </IModal>
    </>
  )
}
