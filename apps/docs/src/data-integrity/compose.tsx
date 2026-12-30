import './styles.ts'
import '@ispa-tech/element-css/editable-text.css'
import '@ispa-tech/element-css/input.css'
import '@ispa-tech/element-css/textarea.css'
import { IEditableText, IInput, IModal, ISelect, ITextarea } from '@ispa-tech/element-react'
import { useEffect, useState } from 'react'
import { emptyCard, expose, READERS, saved, signal } from './readers.ts'
import { modelIs, send } from './record.ts'
import { searcher, type Option } from './searching.ts'

export default function Compose() {
  const [card, setCard] = useState(emptyCard)
  const [renders, setRenders] = useState(0)
  const [dialog, setDialog] = useState(false)
  const [books, setBooks] = useState<Option[]>([])
  const [busy, setBusy] = useState(false)
  const [search] = useState(() => searcher(setBooks, setBusy))
  const set = (part: Partial<typeof card>) => setCard((now) => ({ ...now, ...part }))
  modelIs(() => card)
  useEffect(() => expose({ again: () => setRenders((n) => n + 1), show: () => setDialog(true) }), [])
  return (
    <>
      <output>{renders}</output>
      <form aria-label="Card" onSubmit={(event) => (event.preventDefault(), void send(card))}>
        <p><button type="submit">Save</button></p>
        <IInput name="title" aria-label="Title" showCount value={card.title} onChange={(event) => set({ title: event.target.value })} />
        <ITextarea name="note" aria-label="Note" showCount value={card.note} onChange={(event) => set({ note: event.target.value })} />
        <div><ISelect aria-label="Reader" options={READERS} showSearch value={card.reader} onChange={(reader) => set({ reader: reader ?? null })} /></div>
        <div><ISelect aria-label="Book" showSearch filterOption={false} loading={signal && busy} options={books} value={card.book} onChange={(book) => set({ book: book ?? null })} onSearch={(text) => void search(text)} /></div>
      </form>
      <IEditableText value="Thư viện" label="Shelf" onSave={(value) => void saved.push(value)} />
      <IModal open={dialog} title="Dialog" onClose={() => setDialog(false)}><input aria-label="Inside" /></IModal>
    </>
  )
}
