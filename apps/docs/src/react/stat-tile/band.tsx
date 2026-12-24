import '@ispa-tech/element-css/stat-strip.css'
import '@ispa-tech/element-css/stat-tile.css'
import { IStatStrip, IStatTile } from '@ispa-tech/element-react'

export default function StatTileBand() {
  return (
    <div className="space-y-6 p-6">
      <section className="space-y-2" aria-labelledby="band-three">
        <h2 id="band-three" className="text-sm font-semibold">Three columns</h2>
        <IStatStrip data-gate-target cols={3}>
          <IStatTile label="Orders" value={1284} delta={8.1} />
          <IStatTile label="Revenue" value={48500000} format="currency" delta={-2.4} />
          <IStatTile label="Waiting for shipment" value={23} tone="warning" badge="Ship today" />
        </IStatStrip>
      </section>

      <section className="space-y-2" aria-labelledby="band-four">
        <h2 id="band-four" className="text-sm font-semibold">Four columns, three tiles</h2>
        <IStatStrip data-gate-target cols={4}>
          <IStatTile label="Refund rate (lower is better)" value={1.8} format="percent" delta={-0.6} reverse />
          <IStatTile label="Email quota" value={940} suffix="/ 1,000" meter={94} tone="warning" />
          <IStatTile label="Failed payments" value={7} tone="danger" valueTone="danger" />
        </IStatStrip>
      </section>

      <section className="space-y-2" aria-labelledby="band-five">
        <h2 id="band-five" className="text-sm font-semibold">Five columns: on a phone the odd last tile spans the row</h2>
        <IStatStrip data-gate-target cols={5}>
          <IStatTile label="Visitors" value={98765} />
          <IStatTile label="Sessions" value={143210} />
          <IStatTile label="Pages per session" value={2.7} fractionDigits={1} />
          <IStatTile label="Bounce rate" value={41.3} format="percent" />
          <IStatTile label="Open reports" value={2} href="/?example=stat-tile/figures" description="Open the list" />
        </IStatStrip>
      </section>

      <section className="space-y-2" aria-labelledby="band-six">
        <h2 id="band-six" className="text-sm font-semibold">Six columns, five tiles</h2>
        <IStatStrip data-gate-target cols={6}>
          <IStatTile label="Posts" value={318} />
          <IStatTile label="Pages" value={42} />
          <IStatTile label="Comments" value={1204} />
          <IStatTile label="Members" value={87} />
          <IStatTile label="Plan" value="Business" />
        </IStatStrip>
      </section>
    </div>
  )
}
