import '@ispa-tech/element-css/button.css'
import '@ispa-tech/element-css/confirm.css'
import '@ispa-tech/element-css/toast.css'
import { confirm, IButton, IConfirm, IToast, message } from '@ispa-tech/element-react'
import { useState } from 'react'

const wait = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms))

export default function ConfirmBasic() {
  const [posts, setPosts] = useState(3)
  const [log, setLog] = useState('Nothing yet')

  // onOk returns a promise: OK shows a spinner until it settles, then the dialog closes.
  function remove() {
    confirm({
      title: 'Delete this post?',
      content: 'The post and its comments are removed. This cannot be undone.',
      okText: 'Delete',
      cancelText: 'Keep it',
      okType: 'danger',
      onOk: async () => {
        await wait(600)
        setPosts((count) => count - 1)
        setLog('Deleted')
      },
      onCancel: () => setLog('Kept'),
    })
  }

  // The promise rejects: the dialog stays open, and the page says what went wrong.
  function publish() {
    confirm({
      title: 'Publish to every channel?',
      content: 'This example always fails, to show that the dialog stays open.',
      okText: 'Publish',
      onOk: async () => {
        await wait(400)
        message.error('Could not publish. Try again.', 0)
        throw new Error('offline')
      },
      onCancel: () => setLog('Publish cancelled'),
    })
  }

  return (
    <div className="space-y-4 p-6">
      {/* Once, near the root of the application. */}
      <IConfirm />
      <IToast />
      <p className="max-w-prose text-sm text-ink-muted">
        A confirmation is a modal dialog: the focus starts on OK (on Cancel when the action is destructive), Enter presses it, Escape cancels, and the focus returns to the button that opened it.
      </p>
      <div className="flex flex-wrap gap-2">
        <IButton variant="danger" onClick={remove}>Delete a post</IButton>
        <IButton onClick={publish}>Publish (fails)</IButton>
        <IButton onClick={() => confirm({ title: 'Leave this page?', onOk: () => setLog('Left'), onCancel: () => setLog('Stayed') })}>Leave the page</IButton>
      </div>
      <p className="text-sm text-ink-muted" data-testid="posts">{`Posts: ${posts}`}</p>
      <p className="text-sm text-ink-muted" data-testid="log">{`Last answer: ${log}`}</p>
    </div>
  )
}
