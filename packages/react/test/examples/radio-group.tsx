import '@ispa-tech/element-css/tokens.css'
import '@ispa-tech/element-css/radio.css'
import '@ispa-tech/element-css/radio-group.css'
import { IRadioGroup } from '@ispa-tech/element-react'
import { useState } from 'react'

const options = [{ value: 'draft', label: 'Draft' }, { value: 'published', label: 'Published' }]

export default function Example() {
  const [status, setStatus] = useState('draft')
  return <IRadioGroup value={status} onChange={setStatus} options={options} aria-label="Status" />
}
