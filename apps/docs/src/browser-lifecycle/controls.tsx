import { ICheckbox, IDatePicker, IInput, IInputNumber, IRadioGroup, IRate, ISelect, ISlider, ISwitch, ITextarea } from '@ispa-tech/element-react'
import { useState } from 'react'
import { readDay, writeDay } from '../data-integrity/books.ts'
import { modelIs } from '../data-integrity/record.ts'
import { FIRST, GENRES, SENT, SHELVES, type Values } from './values.ts'

export default function Controls() {
  const [book, setBook] = useState(FIRST)
  modelIs(() => book)
  const set = (part: Partial<Values>) => setBook((now) => ({ ...now, ...part }))
  return (
    <form action={SENT} method="post" aria-label="Book" onReset={() => setBook(FIRST)}>
      <p><button type="submit">Save</button> <button type="reset">Reset</button></p>
      <div><IInput name="title" aria-label="Title" showCount value={book.title} onChange={(event) => set({ title: event.target.value })} /></div>
      <div><ITextarea name="notes" aria-label="Notes" showCount value={book.notes} onChange={(event) => set({ notes: event.target.value })} /></div>
      <div><IInput name="secret" aria-label="Secret" type="password" autoComplete="current-password" value={book.secret} onChange={(event) => set({ secret: event.target.value })} /></div>
      {/* React does not hold this one. */}
      <div><IInput name="login" aria-label="Login" autoComplete="username" defaultValue="" /></div>
      <div><IInputNumber name="copies" aria-label="Copies" max={50} autoComplete="on" value={book.copies} onChange={(copies) => set({ copies: copies! })} /></div>
      <div><ICheckbox name="agree" checked={book.agree} onChange={(event) => set({ agree: event.target.checked })}>Agree</ICheckbox></div>
      <IRadioGroup name="genre" aria-label="Genre" options={GENRES} value={book.genre} onChange={(genre) => set({ genre: String(genre) })} />
      <ISwitch name="lent" aria-label="Lent" value={book.lent} onChange={(lent) => set({ lent })} />
      <ISlider name="score" aria-label="Score" value={book.score} onChange={(score) => set({ score })} />
      <IRate name="rating" aria-label="Rating" value={book.rating} onChange={(rating) => set({ rating })} />
      <div><ISelect name="shelf" aria-label="Shelf" options={SHELVES} showSearch value={book.shelf} onChange={(shelf) => set({ shelf: shelf ?? '' })} /></div>
      <IDatePicker name="due" aria-label="Due" format="DD/MM/YYYY" value={readDay(book.due)} onChange={(due) => set({ due: writeDay(due) ?? '' })} />
    </form>
  )
}
