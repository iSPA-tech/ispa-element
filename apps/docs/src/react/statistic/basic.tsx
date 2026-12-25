import '@ispa-tech/element-css/button.css'
import '@ispa-tech/element-css/count.css'
import '@ispa-tech/element-css/statistic.css'
import { IButton, IStatistic } from '@ispa-tech/element-react'
import { useState } from 'react'

// The Vue box as plain markup.
const BOX = 'i-box bg-surface border border-border shadow-xs rounded-xl p-4 space-y-2.5 *:last:mb-0'

export default function StatisticBasic() {
  const [orders, setOrders] = useState(1280)
  const [revenue, setRevenue] = useState(48500.5)
  return (
    <div className="space-y-4 p-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className={BOX}><IStatistic data-gate-target title="Orders" value={orders} data-testid="orders" /></div>
        <div className={BOX}><IStatistic data-gate-target title="Revenue" value={revenue} precision={2} prefix="$" /></div>
        <div className={BOX}><IStatistic data-gate-target title="Conversion" value={12.4} precision={1} suffix="%" valueStyle={{ color: 'var(--color-success-ink)' }} /></div>
        <div className={BOX}><IStatistic data-gate-target title="Plan" value="Business" /></div>
      </div>
      <div className="flex flex-wrap gap-2">
        <IButton
          size="sm"
          variant="primary"
          data-testid="add"
          onClick={() => {
            setOrders((v) => v + 345)
            setRevenue((v) => v + 12750.25)
          }}
        >
          Add sales
        </IButton>
        <IButton
          size="sm"
          onClick={() => {
            setOrders(1280)
            setRevenue(48500.5)
          }}
        >
          Reset
        </IButton>
      </div>
    </div>
  )
}
