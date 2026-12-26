import '@ispa-tech/element-css/checkbox.css'
import '@ispa-tech/element-css/checkbox-group.css'
import { ICheckbox, ICheckboxGroup } from '@ispa-tech/element-react'
import { useState } from 'react'

const dayOptions = [
  { label: 'Monday', value: 'mon' },
  { label: 'Tuesday', value: 'tue' },
  { label: 'Wednesday', value: 'wed' },
  { label: 'Sunday', value: 'sun', disabled: true },
]
const enabled = dayOptions.filter((day) => !day.disabled).map((day) => day.value)

export default function CheckboxBasic() {
  const [agree, setAgree] = useState(false)
  const [days, setDays] = useState<string[]>(['mon', 'wed'])
  const all = enabled.every((day) => days.includes(day))
  return (
    <div className="max-w-xl space-y-6 p-6">
      <section className="space-y-2" aria-labelledby="checkbox-single">
        <h2 id="checkbox-single" className="text-sm font-semibold">One box</h2>
        <ICheckbox checked={agree} onChange={(event) => setAgree(event.target.checked)} data-testid="agree">I agree to the terms</ICheckbox>
        <p className="text-sm text-ink-muted" data-testid="agree-state">{`Agreed: ${agree}`}</p>
      </section>

      <section className="space-y-2" aria-labelledby="checkbox-group">
        <h2 id="checkbox-group" className="text-sm font-semibold">A group with select all</h2>
        <ICheckbox checked={all} indeterminate={days.length > 0 && !all} onChange={(event) => setDays(event.target.checked ? enabled : [])} data-testid="all">Every day</ICheckbox>
        <div>
          <ICheckboxGroup data-gate-target value={days} onChange={setDays} options={dayOptions} aria-labelledby="checkbox-group" />
        </div>
        <p className="text-sm text-ink-muted" data-testid="days">{`Days: ${days.join(', ')}`}</p>
      </section>

      <section className="space-y-2" aria-labelledby="checkbox-states">
        <h2 id="checkbox-states" className="text-sm font-semibold">States</h2>
        <div className="flex flex-wrap gap-4">
          <ICheckbox checked disabled>Checked, disabled</ICheckbox>
          <ICheckbox disabled>Disabled</ICheckbox>
          <ICheckbox aria-label="No visible label" />
        </div>
      </section>
    </div>
  )
}
