import '@ispa-tech/element-css/input-number.css'
import { IInputNumber } from '@ispa-tech/element-react'

// Inline styles only: the gate also shows this page without Tailwind. The attributes go to the input, so a box around the field is marked.
export default function InputNumberStates() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 16, padding: 24 }}>
      <div style={{ display: 'flex' }} data-gate-target>
        <IInputNumber value={3} aria-label="Quantity" />
      </div>
      <div style={{ display: 'flex' }} data-gate-target>
        <IInputNumber value={12} addonBefore="VND" addonAfter="kg" status="error" style={{ width: 220 }} aria-label="Weight" />
      </div>
      <div style={{ display: 'flex' }} data-gate-target>
        <IInputNumber value={2} look="stepper" size="lg" min={2} aria-label="Guests" />
      </div>
      <div style={{ display: 'flex' }} data-gate-target>
        <IInputNumber value={5} disabled aria-label="Disabled" />
      </div>
    </div>
  )
}
