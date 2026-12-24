import '@ispa-tech/element-css/picker.css'
import '@ispa-tech/element-css/picker-option.css'
import '@ispa-tech/element-css/picker-panel.css'
import '@ispa-tech/element-css/picker-time.css'
import '@ispa-tech/element-css/time-range-picker.css'
import { ITimeRangePicker } from '@ispa-tech/element-react'
import { useState } from 'react'

type Range = [Date, Date] | null

const at = (hours: number, minutes: number) => new Date(2026, 11, 14, hours, minutes)
const pad = (n: number) => String(n).padStart(2, '0')
const fmt = (range: Range) => (range ? range.map((date) => `${pad(date.getHours())}:${pad(date.getMinutes())}`).join(' to ') : '')

export default function TimeRangePickerBasic() {
  const [hours, setHours] = useState<Range>(() => [at(8, 0), at(17, 30)])
  const [shift, setShift] = useState<Range>(null)

  return (
    <div className="max-w-xl space-y-6 p-6">
      <section className="space-y-2" aria-labelledby="trp-string">
        <h2 id="trp-string" className="text-sm font-semibold">Strings with valueFormat</h2>
        <ITimeRangePicker value={hours} onChange={setHours} format="HH:mm" aria-label="Opens at" data-testid="hours" />
        <p className="text-sm text-ink-muted" data-testid="hours-value">{`Hours: ${fmt(hours)}`}</p>
      </section>

      <section className="space-y-2" aria-labelledby="trp-dayjs">
        <h2 id="trp-dayjs" className="text-sm font-semibold">Dayjs values, from empty</h2>
        <ITimeRangePicker value={shift} onChange={setShift} format="HH:mm" aria-label="Shift starts" data-testid="shift" />
        <p className="text-sm text-ink-muted" data-testid="shift-value">{`Shift: ${fmt(shift)}`}</p>
      </section>

      <section className="space-y-2" aria-labelledby="trp-states">
        <h2 id="trp-states" className="text-sm font-semibold">States</h2>
        {/* Inline styles: the page of the `hostile` check has no utilities. */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }} data-gate-target>
          <ITimeRangePicker value={[at(8, 0), at(17, 0)]} disabled aria-label="Disabled" />
          <ITimeRangePicker status="error" aria-label="With an error" />
        </div>
      </section>
    </div>
  )
}
