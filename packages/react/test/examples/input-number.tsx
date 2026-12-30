import '@ispa-tech/element-css/tokens.css'
import '@ispa-tech/element-css/input-number.css'
import { IInputNumber } from '@ispa-tech/element-react'
import { useState } from 'react'

export default function Example() {
  const [guests, setGuests] = useState<number | null>(2)
  return <IInputNumber value={guests} onChange={setGuests} min={0} max={5} aria-label="Guests" />
}
