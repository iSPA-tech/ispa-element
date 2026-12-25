import '@ispa-tech/element-css/date-picker.css'
import '@ispa-tech/element-css/picker.css'
import '@ispa-tech/element-css/picker-calendar.css'
import '@ispa-tech/element-css/picker-cell.css'
import '@ispa-tech/element-css/picker-option.css'
import '@ispa-tech/element-css/picker-panel.css'
import '@ispa-tech/element-css/picker-time.css'
import { IDatePicker } from '@ispa-tech/element-react'
import { useState } from 'react'

const presets = [
  { label: 'Christmas', value: new Date(2026, 11, 25) },
  { label: 'New Year', value: new Date(2027, 0, 1) },
]
// Weekends and the days before the 10th are not available.
const disabledDate = (date: Date) => date.getDay() === 0 || date.getDay() === 6 || date < new Date(2026, 11, 10)
const pad = (n: number) => String(n).padStart(2, '0')
const fmt = (date: Date | null) => (date ? `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` : '')

// The classes of the Vue input and button, which have no React version yet.
const SIZES = {
  xs: { input: 'h-6 text-xs', field: 'px-2 rounded-md', button: 'px-2 py-1 text-xs' },
  sm: { input: 'h-7 text-xs', field: 'px-2 rounded-md', button: 'px-2.5 py-1.5 text-xs' },
  base: { input: 'h-8 text-sm', field: 'px-[11px] rounded-lg', button: 'h-8 px-3 text-sm' },
  md: { input: 'h-9 text-sm', field: 'px-3 rounded-lg', button: 'px-3 py-2 text-sm' },
  lg: { input: 'h-10 text-base', field: 'px-3 rounded-lg', button: 'px-3.5 py-2.5 text-sm' },
}

export default function DatePickerBasic() {
  const [due, setDue] = useState<Date | null>(() => new Date(2026, 11, 14))
  const [birthday, setBirthday] = useState<Date | null>(() => new Date(2026, 11, 14))
  const [workday, setWorkday] = useState<Date | null>(() => new Date(2026, 11, 15))
  const [meeting, setMeeting] = useState<Date | null>(() => new Date(2026, 11, 14, 8, 30))
  const [month, setMonth] = useState<Date | null>(null)
  const [quarter, setQuarter] = useState<Date | null>(null)
  const [year, setYear] = useState<Date | null>(null)
  const [preset, setPreset] = useState<Date | null>(null)

  // The widths that a gate target needs are inline styles: the page of the `hostile` check has no utilities.
  return (
    <div className="max-w-xl space-y-6 p-6">
      <section className="space-y-2" aria-labelledby="dp-dayjs">
        <h2 id="dp-dayjs" className="text-sm font-semibold">A dayjs value</h2>
        <IDatePicker value={due} onChange={setDue} aria-label="Due date" data-testid="due" />
        <p className="text-sm text-ink-muted" data-testid="due-value">Due: {fmt(due)}</p>
      </section>

      <section className="space-y-2" aria-labelledby="dp-string">
        <h2 id="dp-string" className="text-sm font-semibold">A string with valueFormat</h2>
        <IDatePicker value={birthday} onChange={setBirthday} format="DD/MM/YYYY" placeholder="dd/mm/yyyy" aria-label="Birthday" data-testid="birthday" />
        <p className="text-sm text-ink-muted" data-testid="birthday-value">Birthday: {birthday ? `${pad(birthday.getDate())}/${pad(birthday.getMonth() + 1)}/${birthday.getFullYear()}` : ''}</p>
      </section>

      <section className="space-y-2" aria-labelledby="dp-disabled">
        <h2 id="dp-disabled" className="text-sm font-semibold">Weekends and early days are disabled</h2>
        <IDatePicker value={workday} onChange={setWorkday} disabledDate={disabledDate} aria-label="Working day" data-testid="workday" />
        <p className="text-sm text-ink-muted" data-testid="workday-value">Working day: {fmt(workday)}</p>
      </section>

      <section className="space-y-2" aria-labelledby="dp-time">
        <h2 id="dp-time" className="text-sm font-semibold">With a time, and presets</h2>
        <IDatePicker value={meeting} onChange={setMeeting} showTime aria-label="Meeting" className="w-64" data-testid="meeting" />
        <p className="text-sm text-ink-muted" data-testid="meeting-value">Meeting: {meeting ? `${fmt(meeting)} ${pad(meeting.getHours())}:${pad(meeting.getMinutes())}` : ''}</p>
        <IDatePicker value={preset} onChange={setPreset} presets={presets} placeholder="Pick a holiday" aria-label="Holiday" data-testid="holiday" />
        <p className="text-sm text-ink-muted" data-testid="holiday-value">Holiday: {fmt(preset)}</p>
      </section>

      <section className="space-y-2" aria-labelledby="dp-picker">
        <h2 id="dp-picker" className="text-sm font-semibold">Month, quarter and year</h2>
        <div className="flex flex-wrap gap-2">
          <IDatePicker value={month} onChange={setMonth} picker="month" placeholder="Month" aria-label="Month" className="w-40" data-testid="month" />
          <IDatePicker value={quarter} onChange={setQuarter} picker="quarter" placeholder="Quarter" aria-label="Quarter" className="w-40" data-testid="quarter" />
          <IDatePicker value={year} onChange={setYear} picker="year" placeholder="Year" aria-label="Year" className="w-40" data-testid="year" />
        </div>
        <p className="text-sm text-ink-muted" data-testid="month-value">Month: {fmt(month).slice(0, 7)}</p>
      </section>

      <section className="space-y-2" aria-labelledby="dp-states">
        <h2 id="dp-states" className="text-sm font-semibold">States</h2>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }} data-gate-target>
          <IDatePicker value={new Date(2026, 11, 14)} disabled aria-label="Disabled" style={{ width: 160 }} />
          <IDatePicker status="error" placeholder="With an error" aria-label="With an error" style={{ width: 160 }} />
        </div>
      </section>

      <section className="space-y-2" aria-labelledby="dp-sizes">
        <h2 id="dp-sizes" className="text-sm font-semibold">Sizes, level with an input and a button</h2>
        {Object.entries(SIZES).map(([size, look]) => (
          <div key={size} className="flex items-center gap-2" data-row={size}>
            <div style={{ display: 'flex' }} data-gate-target>
              <IDatePicker size={size} aria-label={`Date ${size}`} style={{ width: 160 }} />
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
