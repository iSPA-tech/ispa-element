import '@ispa-tech/element-css/picker.css'
import '@ispa-tech/element-css/picker-calendar.css'
import '@ispa-tech/element-css/picker-cell.css'
import '@ispa-tech/element-css/picker-option.css'
import '@ispa-tech/element-css/picker-panel.css'
import '@ispa-tech/element-css/picker-time.css'
import '@ispa-tech/element-css/range-picker.css'
import { IRangePicker } from '@ispa-tech/element-react'
import { useState } from 'react'

type Range = [Date, Date] | null

const presets = [{ label: 'First week', value: [new Date(2026, 11, 1), new Date(2026, 11, 7)] as [Date, Date] }]
const pad = (n: number) => String(n).padStart(2, '0')
const day = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const moment = (d: Date) => `${day(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}`
const fmt = (v: Range, show = day) => (v ? v.map(show).join(' to ') : '')

export default function RangePickerBasic() {
  const [stay, setStay] = useState<Range>(() => [new Date(2026, 11, 10), new Date(2026, 11, 14)])
  const [period, setPeriod] = useState<Range>(() => [new Date(2026, 11, 1), new Date(2026, 11, 31)])
  const [slot, setSlot] = useState<Range>(null)

  return (
    <div className="max-w-xl space-y-6 p-6">
      <section className="space-y-2" aria-labelledby="rp-dayjs">
        <h2 id="rp-dayjs" className="text-sm font-semibold">Dayjs values</h2>
        <IRangePicker value={stay} onChange={setStay} aria-label="Start date" data-testid="stay" />
        <p className="text-sm text-ink-muted" data-testid="stay-value">{`Stay: ${fmt(stay)}`}</p>
      </section>

      <section className="space-y-2" aria-labelledby="rp-string">
        <h2 id="rp-string" className="text-sm font-semibold">Strings with valueFormat, and presets</h2>
        <IRangePicker value={period} onChange={setPeriod} presets={presets} aria-label="Period start" data-testid="period" />
        <p className="text-sm text-ink-muted" data-testid="period-value">{`Period: ${fmt(period)}`}</p>
      </section>

      <section className="space-y-2" aria-labelledby="rp-time">
        <h2 id="rp-time" className="text-sm font-semibold">With a time</h2>
        <IRangePicker value={slot} onChange={setSlot} showTime format="YYYY-MM-DD HH:mm" aria-label="Window start" className="w-96 max-w-full" data-testid="window" />
        <p className="text-sm text-ink-muted" data-testid="window-value">{`Window: ${fmt(slot, moment)}`}</p>
      </section>

      <section className="space-y-2" aria-labelledby="rp-states">
        <h2 id="rp-states" className="text-sm font-semibold">States</h2>
        {/* Inline styles: the page of the `hostile` check has no utilities. */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }} data-gate-target>
          <IRangePicker value={[new Date(2026, 11, 10), new Date(2026, 11, 14)]} disabled aria-label="Disabled range" />
          <IRangePicker status="error" aria-label="Range with an error" />
        </div>
      </section>
    </div>
  )
}
