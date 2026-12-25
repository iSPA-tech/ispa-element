import '@ispa-tech/element-css/rate.css'
import { IRate } from '@ispa-tech/element-react'

// Inline styles only: the gate also shows this page without Tailwind. The stars take their size from the text.
export default function RateStates() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 16, padding: 24 }}>
      <IRate value={3} aria-label="Score" style={{ fontSize: 20 }} data-gate-target />
      <IRate value={2.5} allowHalf aria-label="Half score" style={{ fontSize: 20 }} data-gate-target />
      <IRate value={4.5} disabled allowHalf style={{ fontSize: 20 }} data-gate-target />
    </div>
  )
}
