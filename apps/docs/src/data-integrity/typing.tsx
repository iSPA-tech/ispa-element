import './styles.ts'
import { IInput, IInputNumber } from '@ispa-tech/element-react'
import { useState } from 'react'
import { modelIs, send } from './record.ts'

// A field whose text is a value only once it is read. The colour has no field in React: it is the value that nobody touches.
export default function Typing() {
  const [shelf, setShelf] = useState({ title: 'Shelf', color: '#112233', copies: 5 as number | null })
  modelIs(() => shelf)
  return (
    <form aria-label="Shelf" onSubmit={(event) => (event.preventDefault(), void send(shelf))}>
      <p><button type="submit">Save</button></p>
      <IInput aria-label="Title" value={shelf.title} onChange={(event) => setShelf((now) => ({ ...now, title: event.target.value }))} />
      <IInputNumber name="copies" aria-label="Copies" min={5} precision={2} value={shelf.copies} onChange={(copies) => setShelf((now) => ({ ...now, copies }))} />
    </form>
  )
}
