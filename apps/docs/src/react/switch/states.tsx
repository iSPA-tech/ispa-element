import '@ispa-tech/element-css/switch.css'
import { ISwitch } from '@ispa-tech/element-react'

// Inline styles only: the gate also shows this page without Tailwind. The turning ring is never the same in two pictures, so it is not marked.
export default function SwitchStates() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 16, padding: 24 }}>
      <ISwitch value showIcon aria-label="On" data-gate-target />
      <ISwitch value={false} size="small" textOn="Turned on" textOff="Turned off" data-gate-target />
      <ISwitch value size="big" loading aria-label="Saving" />
      <ISwitch value title="Weekly digest" desc="Every Monday morning." float="right" style={{ width: 300 }} data-gate-target />
    </div>
  )
}
