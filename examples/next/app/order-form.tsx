'use client'

import { IButton, ICheckbox, IDatePicker, IFormItem, IInput, IInputNumber, IModal, ISelect, ITextarea } from '@ispa-tech/element-react'
import { useState } from 'react'

export function OrderForm() {
  const [name, setName] = useState('')
  const [city, setCity] = useState<string>()
  const [day, setDay] = useState<Date | null>(null)
  const [guests, setGuests] = useState<number | null>(2)
  const [error, setError] = useState('')
  const [open, setOpen] = useState(false)

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        setError(name ? '' : 'Enter a name')
        setOpen(Boolean(name))
      }}
    >
      <IFormItem label="Name" required error={error}>
        <IInput name="name" value={name} onChange={(event) => setName(event.target.value)} />
      </IFormItem>
      <IFormItem label="City">
        <ISelect name="city" value={city} onChange={setCity} showSearch allowClear placeholder="Choose a city" options={[{ value: 'hue', label: 'Hue' }, { value: 'hanoi', label: 'Hanoi' }]} />
      </IFormItem>
      <IFormItem label="Day" htmlFor="day">
        <IDatePicker id="day" name="day" value={day} onChange={setDay} />
      </IFormItem>
      <IFormItem label="Guests" htmlFor="guests">
        <IInputNumber id="guests" name="guests" min={1} max={12} value={guests} onChange={setGuests} />
      </IFormItem>
      <IFormItem label="Note">
        <ITextarea name="note" rows={3} />
      </IFormItem>
      <IFormItem>
        <ICheckbox name="news">Send me the news</ICheckbox>
      </IFormItem>
      <IButton type="submit" variant="primary">
        Place the order
      </IButton>
      <IModal open={open} title="Place this order?" onClose={() => setOpen(false)} onOk={() => setOpen(false)}>
        {name}, {guests} guests
      </IModal>
    </form>
  )
}
