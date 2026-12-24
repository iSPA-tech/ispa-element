import '@ispa-tech/element-css/rating-summary.css'
import { IRatingSummary } from '@ispa-tech/element-react'
import { useState } from 'react'

const distribution = { 5: 812, 4: 304, 3: 71, 2: 29, 1: 18 }

// The stars are as large as the text around them, so the gate's targets state the page's text size.
const TEXT = { fontSize: 16, lineHeight: 1.5 }

export default function RatingSummaryBasic() {
  const [star, setStar] = useState<number | null>(null)
  return (
    <div className="grid gap-10 p-6 sm:grid-cols-2">
      <section className="grid gap-3">
        <h3 className="m-0 text-sm font-semibold text-ink">With reviews</h3>
        <IRatingSummary data-gate-target style={TEXT} average={4.6} count={1234} distribution={distribution} />
      </section>
      <section className="grid gap-3">
        <h3 className="m-0 text-sm font-semibold text-ink">No reviews yet</h3>
        <IRatingSummary data-gate-target style={TEXT} average={0} count={0} />
      </section>
      <section className="grid gap-3 sm:col-span-2">
        <h3 className="m-0 text-sm font-semibold text-ink">Filter by star</h3>
        <IRatingSummary data-gate-target style={TEXT} value={star} onChange={setStar} average={4.6} count={1234} distribution={distribution} filterable className="max-w-md" />
        <p className="m-0 text-sm text-ink-muted" data-testid="picked">{star === null ? 'Showing all reviews' : `Showing ${star}-star reviews`}</p>
      </section>
    </div>
  )
}
