import '@ispa-tech/element-css/segmented.css'
import { ISegmented } from '@ispa-tech/element-react'
import { useState } from 'react'

const periods = [
  { label: 'Day', value: 'day' },
  { label: 'Week', value: 'week' },
  { label: 'Month', value: 'month' },
  { label: 'Quarter', value: 'quarter', disabled: true },
  { label: 'Year', value: 'year' },
]
const views = [
  { label: 'List', value: 'list' },
  { label: 'Board', value: 'board' },
]
// Vietnamese runs longer than English: the indicator is measured, so any label length works.
const cycles = [
  { label: 'Theo tháng', value: 'monthly' },
  { label: 'Theo năm (tiết kiệm 20%)', value: 'yearly' },
]

export default function SegmentedBasic() {
  const [period, setPeriod] = useState<string | number>('week')
  const [view, setView] = useState<string | number>('list')
  const [cycle, setCycle] = useState<string | number>('monthly')
  return (
    <div className="space-y-6 p-6">
      <section className="space-y-2" aria-labelledby="segmented-period">
        <h2 id="segmented-period" className="text-sm font-semibold">Five options, one disabled</h2>
        <ISegmented value={period} onChange={setPeriod} options={periods} aria-label="Reporting period" />
        <p className="text-sm text-ink-muted" data-testid="period">Showing: {period}</p>
      </section>

      <section className="space-y-2" aria-labelledby="segmented-small">
        <h2 id="segmented-small" className="text-sm font-semibold">Small</h2>
        <ISegmented value={view} onChange={setView} options={views} size="sm" aria-label="View" />
      </section>

      <section className="space-y-2" aria-labelledby="segmented-long">
        <h2 id="segmented-long" className="text-sm font-semibold">Long labels</h2>
        <ISegmented value={cycle} onChange={setCycle} options={cycles} aria-label="Chu kỳ thanh toán" />
      </section>
    </div>
  )
}
