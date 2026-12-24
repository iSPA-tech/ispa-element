import '@ispa-tech/element-css/toggle-button.css'
import { IToggleButton } from '@ispa-tech/element-react'
import { useState } from 'react'

export default function ToggleButtonSaveFailed() {
  const [saved, setSaved] = useState(false)
  const [saving, setSaving] = useState(false)
  // The save is refused, so the page puts the button back.
  const change = (value: boolean) => {
    setSaved(value)
    setSaving(true)
    setTimeout(() => {
      setSaved(false)
      setSaving(false)
    }, 600)
  }

  return (
    <div className="flex max-w-xl flex-wrap items-center gap-3 p-6">
      <IToggleButton pressed={saved} onChange={change} loading={saving} label="Save post" icon="bookmark" data-gate-target />
      <p className="text-sm text-ink-muted" role="status">{saving ? 'Saving...' : saved ? 'Saved' : 'Not saved'}</p>
    </div>
  )
}
