import '@ispa-tech/element-css/radio.css'
import '@ispa-tech/element-css/radio-card.css'
import '@ispa-tech/element-css/radio-group.css'
import { IRadioGroup } from '@ispa-tech/element-react'
import { useState } from 'react'

const plans = [
  { label: 'Starter', value: 'starter', description: 'One website, support by email.', extra: '$9' },
  { label: 'Professional', value: 'pro', description: 'Several websites and a whole team.', extra: '$29' },
  { label: 'Agency', value: 'agency', description: 'Closed to new customers for now.', extra: '$89', disabled: true },
]

export default function RadioGroupCard() {
  const [plan, setPlan] = useState('pro')
  return (
    <div className="max-w-2xl space-y-6 p-6">
      <section className="space-y-2" aria-labelledby="card-plans">
        <h2 id="card-plans" className="text-sm font-semibold">Cards in two columns</h2>
        <IRadioGroup data-gate-target look="card" cols={2} value={plan} onChange={setPlan} options={plans} aria-labelledby="card-plans" />
        <p className="text-sm text-ink-muted" data-testid="plan">{`Plan: ${plan}`}</p>
      </section>
    </div>
  )
}
