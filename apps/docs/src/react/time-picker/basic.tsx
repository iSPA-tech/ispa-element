import '@ispa-tech/element-css/picker.css'
import '@ispa-tech/element-css/picker-option.css'
import '@ispa-tech/element-css/picker-panel.css'
import '@ispa-tech/element-css/picker-time.css'
import '@ispa-tech/element-css/time-picker.css'
import { ITimePicker } from '@ispa-tech/element-react'
import { useState } from 'react'

const pad = (n: number) => String(n).padStart(2, '0')
const fmt = (date: Date | null) => (date ? `${pad(date.getHours())}:${pad(date.getMinutes())}` : '')

// The classes of the Vue input and button, which have no React version yet.
const SIZES = {
  xs: { input: 'h-6 text-xs', field: 'px-2 rounded-md', button: 'px-2 py-1 text-xs' },
  sm: { input: 'h-7 text-xs', field: 'px-2 rounded-md', button: 'px-2.5 py-1.5 text-xs' },
  base: { input: 'h-8 text-sm', field: 'px-[11px] rounded-lg', button: 'h-8 px-3 text-sm' },
  md: { input: 'h-9 text-sm', field: 'px-3 rounded-lg', button: 'px-3 py-2 text-sm' },
  lg: { input: 'h-10 text-base', field: 'px-3 rounded-lg', button: 'px-3.5 py-2.5 text-sm' },
}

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
        {Object.entries(SIZES).map(([size, look]) => (
          <div key={size} className="flex items-center gap-2" data-row={size}>
            <div style={{ display: 'flex' }} data-gate-target>
              <ITimePicker size={size} aria-label={`Time ${size}`} style={{ width: 128 }} />
            </div>
            <span className={`i-input inline-flex w-28 min-w-0 items-stretch align-middle ${look.input}`}>
              <span
                className={`relative flex min-w-0 flex-1 items-center gap-1.5 bg-surface text-ink inset-ring inset-ring-border-strong hover:inset-ring-primary has-[:focus-visible]:inset-ring-primary has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus ${look.field}`}
                data-focus-ring=""
              >
                <input className="h-full min-w-0 flex-1 bg-transparent p-0 text-inherit outline-none" aria-label={`Input ${size}`} type="text" defaultValue={size} />
              </span>
            </span>
            <button type="button" className={`inline-flex items-center justify-center gap-1.5 rounded-md bg-surface font-normal text-ink inset-ring inset-ring-border-strong hover:bg-surface-hover ${look.button}`}>
              Save
            </button>
          </div>
        ))}
      </section>
    </div>
  )
}
