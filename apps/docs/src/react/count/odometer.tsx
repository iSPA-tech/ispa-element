import '@ispa-tech/element-css/button.css'
import '@ispa-tech/element-css/count.css'
import { IButton, ICount } from '@ispa-tech/element-react'
import { useState } from 'react'

// The Vue box as plain markup.
const BOX = 'i-box bg-surface border border-border shadow-xs rounded-xl p-4 space-y-2.5 *:last:mb-0'

// The look of the `dd` around the number, on the number itself: the gate takes a target out of its place.
const TEXT = { fontSize: 30, lineHeight: '36px', fontWeight: 600, color: 'var(--color-ink)' } as const

export default function CountOdometer() {
  const [visitors, setVisitors] = useState(98765)
  const [price, setPrice] = useState(1249.5)

  return (
    <div className="space-y-4 p-6">
      <p className="text-sm text-ink-muted">Each digit slides to its new value. Separators stay still, and a new column appears when the number grows.</p>
      <dl className="grid gap-4 sm:grid-cols-2">
        <div className={BOX}>
          <dt className="text-sm text-ink-muted">Visitors</dt>
          <dd className="text-3xl font-semibold"><ICount data-gate-target style={TEXT} value={visitors} mode="odometer" /></dd>
        </div>
        <div className={BOX}>
          <dt className="text-sm text-ink-muted">Average order</dt>
          <dd className="text-3xl font-semibold">
            <ICount data-gate-target style={TEXT} value={price} mode="odometer" duration="slow" format={{ style: 'currency', currency: 'USD' }} />
          </dd>
        </div>
      </dl>
      <div className="flex flex-wrap items-center gap-2">
        <IButton
          size="sm"
          variant="primary"
          onClick={() => {
            setVisitors((v) => v + 1357)
            setPrice((v) => v + 87.25)
          }}
        >
          Next reading
        </IButton>
        <IButton
          size="sm"
          onClick={() => {
            setVisitors(98765)
            setPrice(1249.5)
          }}
        >
          Reset
        </IButton>
      </div>
    </div>
  )
}
