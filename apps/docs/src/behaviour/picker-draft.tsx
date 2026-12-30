import '@ispa-tech/element-css/date-picker.css'
import '@ispa-tech/element-css/picker.css'
import '@ispa-tech/element-css/picker-calendar.css'
import '@ispa-tech/element-css/picker-cell.css'
import '@ispa-tech/element-css/picker-option.css'
import '@ispa-tech/element-css/picker-panel.css'
import '@ispa-tech/element-css/picker-time.css'
import '@ispa-tech/element-css/range-picker.css'
import { formatDate } from '@ispa-tech/element-core'
import { IDatePicker, IRangePicker } from '@ispa-tech/element-react'
import { useState } from 'react'

// A page that keeps the values and sends them in hidden inputs of a form that the browser sends.
export default function PickerDraft() {
  const [due, setDue] = useState<Date | null>(new Date(2026, 0, 15))
  const [stay, setStay] = useState<[Date | null, Date | null] | null>([new Date(2026, 0, 10, 8), new Date(2026, 0, 20, 17)])
  return (
    <form action="/behaviour-sent" target="sink">
      <p><button type="submit">Save</button> <button type="reset">Reset</button></p>
      <p><IDatePicker value={due} onChange={setDue} format="DD/MM/YYYY" aria-label="Due" /></p>
      <p><IRangePicker value={stay} onChange={setStay} showTime={{ format: 'HH:mm' }} className="w-96" /></p>
      <input type="hidden" name="due" value={due ? formatDate(due, 'YYYY-MM-DD') : ''} />
      {stay?.map((date, i) => <input key={i} type="hidden" name="stay" value={date ? formatDate(date, 'YYYY-MM-DD HH:mm') : ''} />)}
      <p style={{ marginTop: '28rem' }}>Plain text</p>
    </form>
  )
}
