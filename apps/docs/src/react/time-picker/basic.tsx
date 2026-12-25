import '@ispa-tech/element-css/button.css'
import '@ispa-tech/element-css/input.css'
import '@ispa-tech/element-css/picker.css'
import '@ispa-tech/element-css/picker-option.css'
import '@ispa-tech/element-css/picker-panel.css'
import '@ispa-tech/element-css/picker-time.css'
import '@ispa-tech/element-css/time-picker.css'
import { IButton, IInput, ITimePicker } from '@ispa-tech/element-react'
import { useState } from 'react'

const pad = (n: number) => String(n).padStart(2, '0')
const fmt = (date: Date | null) => (date ? `${pad(date.getHours())}:${pad(date.getMinutes())}` : '')

const SIZES = ['xs', 'sm', 'base', 'md', 'lg']

export default function TimePickerBasic() {
  const [opens, setOpens] = useState<Date | null>(() => new Date(2026, 11, 14, 8, 30))
  const [clock, setClock] = useState<Date | null>(() => new Date(2026, 11, 14, 15, 0))

  // The widths that a gate target needs are inline styles: the page of the `hostile` check has no utilities.
  return (
    <div className="max-w-xl space-y-6 p-6">
      <section className="space-y-2" aria-labelledby="tp-string">
        <h2 id="tp-string" className="text-sm font-semibold">A string with valueFormat</h2>
        <ITimePicker value={opens} onChange={setOpens} format="HH:mm" aria-label="Opens at" data-testid="opens" />
        <p className="text-sm text-ink-muted" data-testid="opens-value">{`Opens: ${fmt(opens)}`}</p>
      </section>

      <section className="space-y-2" aria-labelledby="tp-12">
        <h2 id="tp-12" className="text-sm font-semibold">A 12 hour clock, in 15 minute steps</h2>
        <ITimePicker value={clock} onChange={setClock} use12Hours format="h:mm A" minuteStep={15} aria-label="Clock" data-testid="clock" />
        <p className="text-sm text-ink-muted" data-testid="clock-value">{`Clock: ${fmt(clock)}`}</p>
      </section>

      <section className="space-y-2" aria-labelledby="tp-states">
        <h2 id="tp-states" className="text-sm font-semibold">States</h2>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }} data-gate-target>
          <ITimePicker value={new Date(2026, 11, 14, 8, 30)} disabled aria-label="Disabled" style={{ width: 128 }} />
          <ITimePicker status="error" aria-label="With an error" style={{ width: 128 }} />
        </div>
      </section>

      <section className="space-y-2" aria-labelledby="tp-sizes">
        <h2 id="tp-sizes" className="text-sm font-semibold">Sizes, level with an input and a button</h2>
        {SIZES.map((size) => (
          <div key={size} className="flex items-center gap-2" data-row={size}>
            <div style={{ display: 'flex' }} data-gate-target>
              <ITimePicker size={size} aria-label={`Time ${size}`} style={{ width: 128 }} />
            </div>
            <IInput className="w-28" size={size} aria-label={`Input ${size}`} defaultValue={size} />
            <IButton size={size}>Save</IButton>
          </div>
        ))}
      </section>
    </div>
  )
}
