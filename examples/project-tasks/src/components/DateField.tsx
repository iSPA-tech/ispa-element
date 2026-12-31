import { IDatePicker } from '@ispa-tech/element-react'
import type { FocusEvent, KeyboardEvent } from 'react'
import { DAY_FORMAT, dateOf, dayFromNumbers, dayOf, formatDay, type Day } from '../domain/dates'

/**
 * A date in the one format of the application. The picker reads only the format it shows, such as "31 Dec 2026"; people type
 * "31/12/2026", so such a text is written out before the picker reads it.
 */
export function DateField({ id, name, value, onChange, optional, placeholder }: { id?: string; name?: string; value: Day | null; onChange: (day: Day | null) => void; optional?: boolean; placeholder?: string }) {
  function writeOut(event: FocusEvent | KeyboardEvent) {
    const input = event.target as HTMLInputElement
    const day = dayFromNumbers(input.value ?? '')
    if (!day) return
    // The native setter and an event of the field, so that React hears it as typing.
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, formatDay(day))
    input.dispatchEvent(new Event('input', { bubbles: true }))
  }
  return (
    <div onBlurCapture={writeOut} onKeyDownCapture={(event) => event.key === 'Enter' && writeOut(event)}>
      <IDatePicker
        id={id}
        name={name}
        className="w-full"
        format={DAY_FORMAT}
        locale="en-GB"
        allowClear={optional ?? false}
        placeholder={placeholder}
        value={value ? dateOf(value) : null}
        onChange={(date) => onChange(date && dayOf(date))}
      />
    </div>
  )
}
