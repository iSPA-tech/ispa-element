import '@ispa-tech/element-css/toast.css'
import { IToast, message } from '@ispa-tech/element-react'
import { useEffect } from 'react'

// Every look at once, and none of them leaves.
export default function ToastOpen() {
  useEffect(() => {
    message.success({ content: 'Saved', key: 'success', duration: 0, action: { label: 'Undo' } })
    message.error({ content: 'Could not save', key: 'error' })
    message.warning({ content: 'Storage is almost full', duration: 0 })
    message.warning({ content: 'Storage is almost full', duration: 0 })
    return () => message.destroy()
  }, [])
  return (
    <div className="p-6">
      <p className="text-sm">The page behind the messages.</p>
      {/* As high as its messages, so that the check under a host theme can lay it out. */}
      <IToast style={{ height: 'max-content' }} data-gate-target />
    </div>
  )
}
