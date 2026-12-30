import '@ispa-tech/element-css/button.css'
import '@ispa-tech/element-css/confirm.css'
import { confirm, IConfirm } from '@ispa-tech/element-react'
import { useEffect } from 'react'

export default function ConfirmOpen() {
  useEffect(() => confirm({ title: 'Delete the site?', content: 'Its pages are removed for good.', okText: 'Delete site', okType: 'danger', confirmText: 'my-site' }).destroy, [])
  return (
    <div className="p-6">
      <p className="text-sm">The page behind the dialog.</p>
      <IConfirm data-gate-target />
    </div>
  )
}
