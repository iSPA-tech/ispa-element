import '@ispa-tech/element-css/tokens.css'
import '@ispa-tech/element-css/picker.css'
import '@ispa-tech/element-css/picker-panel.css'
import '@ispa-tech/element-css/picker-calendar.css'
import '@ispa-tech/element-css/picker-cell.css'
import '@ispa-tech/element-css/range-picker.css'
import { IRangePicker } from '@ispa-tech/element-react'
import { useState } from 'react'

export default function Example() {
  const [stay, setStay] = useState<[Date, Date] | null>([new Date(2026, 11, 10), new Date(2026, 11, 14)])
  return <IRangePicker value={stay} onChange={setStay} format="DD/MM/YYYY" aria-label="Stay" />
}
