import '@ispa-tech/element-css/countdown.css'
import { ICountdown } from '@ispa-tech/element-react'

// Three days and a half ahead of now: the gate freezes the clock, so the numbers are the same on every run.
const to = Date.now() + 3 * 86_400_000 + 3.5 * 3_600_000

export default function CountdownBasic() {
  return (
    <div className="grid max-w-xl gap-8 p-6">
      <ICountdown to={to} label="Sale ends" locale="en" data-gate-target />
      <ICountdown to={to} units={['hours', 'minutes']} label="Doors open" locale="en" showDate={false} data-gate-target />
    </div>
  )
}
