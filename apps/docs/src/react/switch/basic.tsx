import '@ispa-tech/element-css/switch.css'
import { ISwitch } from '@ispa-tech/element-react'
import { useState } from 'react'

const tones = ['success', 'primary', 'info', 'warning', 'danger', 'secondary']

export default function SwitchBasic() {
  const [notifications, setNotifications] = useState(true)
  const [weekly, setWeekly] = useState(false)
  const [big, setBig] = useState(true)
  const [status, setStatus] = useState(false)
  const [toneState, setToneState] = useState<Record<string, boolean>>(() => Object.fromEntries(tones.map((t) => [t, true])))
  return (
    <div className="space-y-6 p-6">
      <section className="space-y-3" aria-labelledby="switch-sizes">
        <h2 id="switch-sizes" className="text-sm font-semibold">Sizes</h2>
        <div className="flex flex-wrap items-center gap-6">
          <ISwitch value={weekly} onChange={setWeekly} size="small" aria-label="Weekly summary (small)" />
          <ISwitch value={notifications} onChange={setNotifications} aria-label="Notifications (default)" />
          <ISwitch value={big} onChange={setBig} size="big" aria-label="Maintenance mode (big)" />
        </div>
        <p className="text-sm text-ink-muted" data-testid="state">
          Small: {weekly ? 'on' : 'off'}. Default: {notifications ? 'on' : 'off'}. Big: {big ? 'on' : 'off'}.
        </p>
      </section>

      <section className="space-y-3" aria-labelledby="switch-icons">
        <h2 id="switch-icons" className="text-sm font-semibold">With an icon on the knob</h2>
        <div className="flex flex-wrap items-center gap-6">
          <ISwitch value={weekly} onChange={setWeekly} showIcon aria-label="Weekly summary, with icon" />
          <ISwitch value={notifications} onChange={setNotifications} showIcon size="big" aria-label="Notifications, with icon" />
        </div>
      </section>

      <section className="space-y-3" aria-labelledby="switch-tones">
        <h2 id="switch-tones" className="text-sm font-semibold">Tones when on</h2>
        <div className="flex flex-wrap items-center gap-6">
          {tones.map((t) => (
            <ISwitch key={t} value={toneState[t]} onChange={(on) => setToneState((now) => ({ ...now, [t]: on }))} colorOn={t} aria-label={`Tone ${t}`} />
          ))}
        </div>
      </section>

      <section className="space-y-3" aria-labelledby="switch-values">
        <h2 id="switch-values" className="text-sm font-semibold">Custom values and disabled</h2>
        <div className="flex flex-wrap items-center gap-6">
          <ISwitch value={status} onChange={setStatus} aria-label="Account status" />
          <ISwitch value disabled aria-label="Locked on" />
          <ISwitch value={false} disabled aria-label="Locked off" />
        </div>
        {/* The React switch takes a boolean: the page maps it to its own values. */}
        <p className="text-sm text-ink-muted">
          The value started as null and was normalised to: <code>{status ? 'active' : 'inactive'}</code>
        </p>
      </section>
    </div>
  )
}
