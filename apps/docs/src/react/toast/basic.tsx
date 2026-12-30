import '@ispa-tech/element-css/button.css'
import '@ispa-tech/element-css/toast.css'
import { IButton, IToast, message } from '@ispa-tech/element-react'
import { useState } from 'react'

// The same key makes the second message replace the first in place.
function publish() {
  message.loading({ content: 'Publishing the post', key: 'publish', duration: 0 })
  window.setTimeout(() => message.success({ content: 'Post published', key: 'publish' }), 1200)
}

export default function ToastBasic() {
  const [restored, setRestored] = useState(0)

  // The content can be an element when the message needs more than text.
  function removeTag() {
    const close = message.success({
      duration: 8,
      content: (
        <span>
          {'Tag "Featured" removed. '}
          <button
            type="button"
            className="font-medium underline cursor-pointer"
            onClick={() => {
              setRestored((count) => count + 1)
              close()
            }}
          >
            Undo
          </button>
        </span>
      ),
    })
  }

  return (
    <div className="space-y-6 p-6">
      {/* Once, near the root of the application. */}
      <IToast />
      <section className="space-y-2" aria-labelledby="toast-variants">
        <h2 id="toast-variants" className="text-sm font-semibold">Variants</h2>
        <p className="text-sm text-ink-muted">Each message leaves after 3 seconds unless a duration is given. Hover or focus a message to keep it.</p>
        <div className="flex flex-wrap gap-2">
          <IButton onClick={() => message.success('Changes saved')}>Success</IButton>
          <IButton onClick={() => message.info('A new version is available')}>Info</IButton>
          <IButton onClick={() => message.warning('Storage is almost full', 6)}>Warning (6s)</IButton>
          <IButton variant="danger" onClick={() => message.error('Could not save. Check the connection and try again.', 0)}>Error (stays)</IButton>
        </div>
      </section>

      <section className="space-y-2" aria-labelledby="toast-flow">
        <h2 id="toast-flow" className="text-sm font-semibold">Loading, then a result</h2>
        <div className="flex flex-wrap gap-2">
          <IButton variant="primary" onClick={publish}>Publish</IButton>
          <IButton onClick={removeTag}>Remove a tag (with Undo)</IButton>
          <IButton variant="ghost" onClick={() => message.destroy()}>Close all</IButton>
        </div>
        <p className="text-sm text-ink-muted" data-testid="restored">{`Undo used: ${restored}`}</p>
      </section>
    </div>
  )
}
