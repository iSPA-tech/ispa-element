import './styles.ts'
import { IButton, IDatePicker, IInputNumber, ISelect, ISlider, ISwitch } from '@ispa-tech/element-react'
import { useState } from 'react'
import { FIRST, readDay, SHELVES, writeDay } from './books.ts'
import { modelIs, send } from './record.ts'

export default function Book() {
  const [book, setBook] = useState(FIRST)
  const [saving, setSaving] = useState(false)
  modelIs(() => book)
  const set = (part: Partial<typeof book>) => setBook((now) => ({ ...now, ...part }))
  async function save() {
    setSaving(true)
    await send(book)
    setSaving(false)
  }
  return (
    <form aria-label="Book" onSubmit={(event) => (event.preventDefault(), void save())} onReset={() => setBook(FIRST)}>
      <div><IButton type="submit" loading={saving}>Save</IButton> <button type="reset">Reset</button></div>
      <div><label>Title <input name="title" value={book.title} onChange={(event) => set({ title: event.target.value })} /></label></div>
      <div><IInputNumber name="copies" aria-label="Copies" value={book.copies} onChange={(copies) => set({ copies })} /></div>
      <ISwitch name="lent" aria-label="Lent" value={book.lent} onChange={(lent) => set({ lent })} />
      <div><ISlider name="score" aria-label="Score" value={book.score} onChange={(score) => set({ score })} /></div>
      <div><ISelect name="shelf" aria-label="Shelf" options={SHELVES} showSearch value={book.shelf} onChange={(shelf) => set({ shelf: shelf ?? null })} /></div>
      <IDatePicker name="due" aria-label="Due" format="DD/MM/YYYY" value={readDay(book.due)} onChange={(due) => set({ due: writeDay(due) })} />
    </form>
  )
}
