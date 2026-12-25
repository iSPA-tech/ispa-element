import '@ispa-tech/element-css/switch.css'
import { ISwitch } from '@ispa-tech/element-react'
import { useState } from 'react'

export default function SwitchLabels() {
  const [repeat, setRepeat] = useState(false)
  const [allDay, setAllDay] = useState(true)
  const [autoPassword, setAutoPassword] = useState(true)
  const [digest, setDigest] = useState(false)
  const [twoFactor, setTwoFactor] = useState(true)
  return (
    <div className="max-w-xl space-y-6 p-6">
      <section className="space-y-3" aria-labelledby="switch-state-text">
        <h2 id="switch-state-text" className="text-sm font-semibold">State text</h2>
        <p className="text-sm text-ink-muted">The text names the switch, and a click on it toggles the switch.</p>
        <div className="flex flex-col items-start gap-3">
          <ISwitch value={repeat} onChange={setRepeat} textOn="Repeat this event" colorOff="secondary" showIcon size="small" />
          <ISwitch value={allDay} onChange={setAllDay} textOn="All day" colorOff="secondary" showIcon size="small" />
          <ISwitch value={autoPassword} onChange={setAutoPassword} textOn="Turned on" textOff="Turned off" size="small" />
        </div>
      </section>

      <section className="space-y-3" aria-labelledby="switch-title">
        <h2 id="switch-title" className="text-sm font-semibold">Title and description</h2>
        {/* The Vue box as plain markup: it has no React version yet. */}
        <div className="i-box bg-surface border border-border shadow-xs rounded-xl p-4 space-y-2.5 *:last:mb-0">
          <ISwitch value={digest} onChange={setDigest} title="Weekly digest" desc="A summary of new orders and comments, every Monday morning." float="right" />
          <ISwitch value={twoFactor} onChange={setTwoFactor} title="Two-step sign-in" desc="Ask for a code from your phone after the password." float="right" colorOn="primary" />
        </div>
      </section>
    </div>
  )
}
