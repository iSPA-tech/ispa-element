import '@ispa-tech/element-css/button.css'
import '@ispa-tech/element-css/count.css'
import { IButton, ICount } from '@ispa-tech/element-react'
import { useState } from 'react'

// The Vue box as plain markup.
const BOX = 'i-box bg-surface border border-border shadow-xs rounded-xl p-4 space-y-2.5 *:last:mb-0'

// The look of the `dd` around the number, on the number itself: the gate takes a target out of its place.
const TEXT = { fontSize: 24, lineHeight: '32px', fontWeight: 600, color: 'var(--color-ink)', fontVariantNumeric: 'tabular-nums' } as const

export default function CountUp() {
  const [orders, setOrders] = useState<number | null>(1280)
  const [revenue, setRevenue] = useState(48500000)
  const [rate, setRate] = useState(0.124)

  function addSales() {
    setOrders((v) => (v ?? 0) + 345)
    setRevenue((v) => v + 12750000)
    setRate((v) => Math.min(1, v + 0.031))
  }
  function reset() {
    setOrders(1280)
    setRevenue(48500000)
    setRate(0.124)
  }

  return (
    <div className="space-y-4 p-6">
      <p className="text-sm text-ink-muted">The number counts to a new value when it changes. It does not count on first render.</p>
      <dl className="grid gap-4 sm:grid-cols-3">
        <div className={BOX}>
          <dt className="text-sm text-ink-muted">Orders</dt>
          <dd className="text-2xl font-semibold tabular-nums"><ICount data-gate-target style={TEXT} value={orders} /></dd>
        </div>
        <div className={BOX}>
          <dt className="text-sm text-ink-muted">Revenue</dt>
          <dd className="text-2xl font-semibold tabular-nums">
            <ICount data-gate-target style={TEXT} value={revenue} format={{ style: 'currency', currency: 'VND' }} duration="slower" />
          </dd>
        </div>
        <div className={BOX}>
          <dt className="text-sm text-ink-muted">Conversion</dt>
          <dd className="text-2xl font-semibold tabular-nums">
            <ICount data-gate-target style={TEXT} value={rate} format={{ style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 }} />
          </dd>
        </div>
      </dl>
      <div className="flex flex-wrap items-center gap-2">
        <IButton size="sm" variant="primary" onClick={addSales}>Add sales</IButton>
        <IButton size="sm" onClick={reset}>Reset</IButton>
        <IButton size="sm" variant="ghost" onClick={() => setOrders(null)}>Clear orders</IButton>
      </div>
    </div>
  )
}
