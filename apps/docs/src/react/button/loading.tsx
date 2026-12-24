import '@ispa-tech/element-css/button.css'
import { IButton } from '@ispa-tech/element-react'
import { useState } from 'react'

const ROW = { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 } as const
const check = (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style={{ flexShrink: 0 }}>
    <path d="M21,7L9,19L3.5,13.5L4.91,12.09L9,16.17L19.59,5.59L21,7Z" />
  </svg>
)

// A host theme may give every button a margin, which the compiled CSS leaves to the page.
const FLUSH = { margin: 0 }

export default function ButtonLoading() {
  const [publishing, setPublishing] = useState(false)
  return (
    <div className="space-y-4 p-6">
      <p className="text-sm text-ink-muted">
        A loading button is busy: it ignores presses and keeps the focus. The spinner takes the place of the icon slot.
      </p>
      <div className="flex flex-wrap items-center gap-2" style={ROW}>
        <IButton style={FLUSH} loading>Saving</IButton>
        <IButton style={FLUSH} variant="primary" loading icon={check}>Saving</IButton>
        <IButton style={FLUSH} variant="danger" size="md" loading>Deleting</IButton>
        <IButton style={FLUSH} variant="primary" size="lg" loading>Publishing</IButton>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <IButton variant="primary" loading={publishing} icon={check} onClick={() => setPublishing(true)}>Publish</IButton>
        <IButton disabled={!publishing} onClick={() => setPublishing(false)}>Cancel publishing</IButton>
      </div>
    </div>
  )
}
