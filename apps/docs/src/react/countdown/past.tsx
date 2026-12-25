import '@ispa-tech/element-css/countdown.css'
import { ICountdown } from '@ispa-tech/element-react'

const to = Date.now() - 86_400_000

export default function CountdownPast() {
  return (
    <div className="grid max-w-xl gap-8 p-6">
      <ICountdown to={to} label="Sale ended" locale="en" data-gate-target />
    </div>
  )
}
