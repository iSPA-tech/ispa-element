import '@ispa-tech/element-css/button.css'
import '@ispa-tech/element-css/stat-strip.css'
import '@ispa-tech/element-css/stat-tile.css'
import { IButton, IStatStrip, IStatTile } from '@ispa-tech/element-react'
import { useState } from 'react'

export default function StatTileLoading() {
  const [loading, setLoading] = useState(true)

  return (
    <div className="space-y-4 p-6">
      <p className="text-sm text-ink-muted">
        While loading, a block stands in for the value. The label stays, so the layout does not jump.
      </p>
      <IStatStrip cols={3}>
        <IStatTile label="Orders" value={1284} delta={8.1} loading={loading} />
        <IStatTile label="Revenue" value={48500000} format="currency" loading={loading} />
        <IStatTile label="Waiting for shipment" value={23} tone="warning" badge="Ship today" loading={loading} />
      </IStatStrip>
      <div className="grid gap-3 sm:grid-cols-2">
        <IStatTile label="Always loading" value={0} loading description="The description stays visible" />
        {/* A loading block pulses for ever, so only the loaded tile is a gate target. */}
        <IStatTile data-gate-target label="Loaded" value={512} description="For comparison" />
      </div>
      <IButton size="sm" onClick={() => setLoading(!loading)}>{loading ? 'Show figures' : 'Show loading state'}</IButton>
    </div>
  )
}
