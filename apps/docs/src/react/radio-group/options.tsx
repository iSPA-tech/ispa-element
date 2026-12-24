import '@ispa-tech/element-css/radio.css'
import '@ispa-tech/element-css/radio-group.css'
import { IRadioGroup } from '@ispa-tech/element-react'
import { useState } from 'react'

const statuses = [
  { label: 'Bản nháp', value: 'draft' },
  { label: 'Chờ duyệt', value: 'review', disabled: true },
  { label: 'Đã đăng', value: 'published' },
]

export default function RadioGroupOptions() {
  const [status, setStatus] = useState('draft')
  return (
    <div className="max-w-xl space-y-6 p-6">
      <section className="space-y-2" aria-labelledby="radio-options">
        <h2 id="radio-options" className="text-sm font-semibold">Radios from options, one disabled</h2>
        <div style={{ display: 'flex' }} data-gate-target>
          <IRadioGroup value={status} onChange={setStatus} options={statuses} aria-labelledby="radio-options" />
        </div>
        <p className="text-sm text-ink-muted" data-testid="status">{`Status: ${status}`}</p>
      </section>

      <section className="space-y-2" aria-labelledby="radio-disabled">
        <h2 id="radio-disabled" className="text-sm font-semibold">Column, disabled</h2>
        <IRadioGroup defaultValue="a" disabled layout="column" options={[{ value: 'a' }, { value: 'b' }]} aria-labelledby="radio-disabled" />
      </section>
    </div>
  )
}
