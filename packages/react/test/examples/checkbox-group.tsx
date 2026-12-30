import '@ispa-tech/element-css/tokens.css'
import '@ispa-tech/element-css/checkbox.css'
import '@ispa-tech/element-css/checkbox-group.css'
import { ICheckboxGroup } from '@ispa-tech/element-react'
import { useState } from 'react'

const options = [{ value: 'mon', label: 'Monday' }, { value: 'tue', label: 'Tuesday' }]

export default function Example() {
  const [days, setDays] = useState(['mon'])
  return <ICheckboxGroup value={days} onChange={setDays} options={options} aria-label="Days" />
}
