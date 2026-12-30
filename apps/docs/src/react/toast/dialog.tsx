import '@ispa-tech/element-css/button.css'
import '@ispa-tech/element-css/modal.css'
import '@ispa-tech/element-css/toast.css'
import { IButton, IModal, IToast, message } from '@ispa-tech/element-react'
import { useState } from 'react'

export default function ToastDialog() {
  const [editing, setEditing] = useState(false)
  return (
    <div className="space-y-6 p-6">
      <IToast />
      <section className="space-y-2" aria-labelledby="toast-dialog">
        <h2 id="toast-dialog" className="text-sm font-semibold">Over a dialog</h2>
        <IButton onClick={() => setEditing(true)}>Open a dialog</IButton>
        <IModal open={editing} title="Edit the post" okText="Save" onOk={() => void message.error({ content: 'Could not save the post', merge: false })} onClose={() => setEditing(false)}>
          <p>Saving always fails here, and the message shows over the dialog.</p>
        </IModal>
      </section>
    </div>
  )
}
