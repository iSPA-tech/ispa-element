import '@ispa-tech/element-css/button.css'
import { IButton } from '@ispa-tech/element-react'
import { useState } from 'react'

// Inline styles: the page of the `hostile` check has no utilities.
const ROW = { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 } as const

// A host theme may give every button a margin, which the compiled CSS leaves to the page.
const FLUSH = { margin: 0 }

export default function ButtonBasic() {
  const [presses, setPresses] = useState(0)
  return (
    <div className="space-y-4 p-6">
      <div style={ROW}>
        {/* The spinner turns all the time, so the busy button stays out of the picture the hostile check compares. */}
        <div style={ROW} data-gate-target>
          <IButton style={FLUSH} variant="primary" onClick={() => setPresses(presses + 1)}>Save</IButton>
          <IButton style={FLUSH} onClick={() => setPresses(presses + 1)}>Cancel</IButton>
          <IButton style={FLUSH} variant="primary" danger>Delete</IButton>
          <IButton style={FLUSH} variant="link" href="#more">Read more</IButton>
          <IButton style={FLUSH} disabled>Disabled</IButton>
        </div>
        <IButton style={FLUSH} loading>Saving</IButton>
      </div>
      <p className="text-sm text-ink-muted" data-testid="presses">{`Presses: ${presses}`}</p>
    </div>
  )
}
