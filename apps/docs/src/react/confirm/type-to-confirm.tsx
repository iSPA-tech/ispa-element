import '@ispa-tech/element-css/button.css'
import '@ispa-tech/element-css/confirm.css'
import { confirm, IButton, IConfirm } from '@ispa-tech/element-react'
import { useState } from 'react'

export default function ConfirmTyped() {
  const [log, setLog] = useState('Nothing yet')

  // The person must type the name of the site before OK works.
  function remove() {
    confirm({
      title: 'Delete the site my-site?',
      content: 'Its pages and files are removed for good. This cannot be undone.',
      okText: 'Delete site',
      cancelText: 'Keep it',
      okType: 'danger',
      confirmText: 'my-site',
      onOk: () => setLog('Deleted'),
      onCancel: () => setLog('Kept'),
    })
  }

  return (
    <div className="space-y-4 p-6">
      <IConfirm />
      <p className="max-w-prose text-sm text-ink-muted">
        For an action that cannot be undone, the dialog asks for a text first. OK stays disabled until the text matches, and Enter in the field does nothing before that.
      </p>
      <IButton variant="danger" onClick={remove}>Delete the site</IButton>
      <p className="text-sm text-ink-muted" data-testid="log">{`Last answer: ${log}`}</p>
    </div>
  )
}
