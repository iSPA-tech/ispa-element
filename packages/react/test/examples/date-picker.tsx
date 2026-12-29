import '@ispa-tech/element-css/tokens.css'
import '@ispa-tech/element-css/picker.css'
import '@ispa-tech/element-css/picker-panel.css'
import '@ispa-tech/element-css/picker-calendar.css'
import '@ispa-tech/element-css/picker-cell.css'
import '@ispa-tech/element-css/date-picker.css'
import { IDatePicker } from '@ispa-tech/element-react'
import { useState } from 'react'

export default function Example() {
  const [due, setDue] = useState<Date | null>(new Date(2026, 11, 14))
  return <IDatePicker value={due} onChange={setDue} format="DD/MM/YYYY" aria-label="Due date" />
}
