import '@ispa-tech/element-css/button.css'
import '@ispa-tech/element-css/stat-tile.css'
import { IButton, IStatTile } from '@ispa-tech/element-react'
import { useState } from 'react'

export default function StatTileFigures() {
  const [views, setViews] = useState(12480)
  const [revenue, setRevenue] = useState(192900000)
  const [opened, setOpened] = useState(0)

  return (
    <div className="space-y-4 p-6">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <IStatTile data-gate-target label="Page views" value={views} previous={10400} description="Compared with last week" />
        <IStatTile data-gate-target label="Revenue" value={revenue} format="currency" delta={-3.2} />
        <IStatTile data-gate-target label="Conversion rate" value={4.6} format="percent" delta={0} />
        <IStatTile data-gate-target label="Average response time (lower is better)" value={2.4} fractionDigits={1} delta={12} reverse suffix="s" />
        <IStatTile data-gate-target label="Email quota" value={940} suffix="/ 1,000" meter={94} tone="warning" badge="Top up soon" />
        <IStatTile data-gate-target label="Failed payments" value={7} tone="danger" valueTone="danger" badge="Needs review" />
        <IStatTile data-gate-target label="Published posts" value={318} valueTone="success" tone="success" badge="On track" />
        <IStatTile label="Plan" value="Business" description={<>{'Renews on '}<strong className="font-medium text-ink-muted">1 March</strong></>} />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <IStatTile data-gate-target label="Opens a panel (button tile)" value={opened} description="Activate to count" onClick={() => setOpened((n) => n + 1)} />
        <IStatTile data-gate-target label="Goes to the button examples (link tile)" value={3} href="/?example=button/variants" description="Three examples" />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <IButton
          size="sm"
          variant="primary"
          onClick={() => {
            setViews((n) => n + 1860)
            setRevenue((n) => n + 8450000)
          }}
        >
          Add a day of traffic
        </IButton>
        <IButton
          size="sm"
          onClick={() => {
            setViews(12480)
            setRevenue(192900000)
          }}
        >
          Reset
        </IButton>
      </div>
    </div>
  )
}
