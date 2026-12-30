import '@ispa-tech/element-css/date-picker.css'
import '@ispa-tech/element-css/picker.css'
import '@ispa-tech/element-css/picker-calendar.css'
import '@ispa-tech/element-css/picker-cell.css'
import '@ispa-tech/element-css/picker-option.css'
import '@ispa-tech/element-css/picker-panel.css'
import '@ispa-tech/element-css/picker-time.css'
import '@ispa-tech/element-css/range-picker.css'
import '@ispa-tech/element-css/time-picker.css'
import { IDatePicker, IRangePicker, ITimePicker } from '@ispa-tech/element-react'
import { useState } from 'react'
import { first, written } from './dates.ts'
import { modelIs, send } from './record.ts'

const locale = new URLSearchParams(location.search).get('locale') ?? undefined

export default function Fields() {
  const [loan, setLoan] = useState(first)
  modelIs(() => written(loan))
  const set = (part: Partial<typeof loan>) => setLoan((now) => ({ ...now, ...part }))
  return (
    <form aria-label="Loan" onSubmit={(event) => (event.preventDefault(), void send(written(loan)))}>
      <p><button type="submit">Save</button></p>
      <p><label>Title <input name="title" value={loan.title} onChange={(event) => set({ title: event.target.value })} /></label></p>
      <IDatePicker name="due" aria-label="Due" format="DD/MM/YYYY" locale={locale} value={loan.due} onChange={(due) => set({ due })} />
      <br />
      <IRangePicker name="period" showTime={{ format: 'HH:mm' }} format="DD/MM/YYYY HH:mm" locale={locale} value={loan.period} onChange={(period) => set({ period })} />
      <br />
      <ITimePicker name="at" aria-label="At" format="HH:mm" value={loan.at} onChange={(at) => set({ at })} />
    </form>
  )
}
