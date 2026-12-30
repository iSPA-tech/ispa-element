import './styles.ts'
import { IInputNumber, IModal } from '@ispa-tech/element-react'
import { useEffect, useRef, useState } from 'react'
import { modelIs, send } from './record.ts'

export default function RecordDialog() {
  const [record, setRecord] = useState({ id: 0, title: '', copies: 0 as number | null })
  const [open, setOpen] = useState(false)
  // The page closes the dialog itself, so it asks whether the answer is for the opening that is on the screen.
  const opening = useRef(0)
  modelIs(() => record)
  useEffect(() => {
    const edit = (id: number) => (opening.current++, setRecord({ id, title: `Book ${id}`, copies: id }), setOpen(true))
    Object.assign(window, { edit, shut: () => setOpen(false) })
  }, [])
  const save = async () => {
    const mine = opening.current
    await send(record)
    if (mine === opening.current) setOpen(false)
  }
  return (
    <IModal open={open} title="Book" okText="Save" onClose={() => setOpen(false)} onOk={save}>
      <p><label>Title <input name="title" value={record.title} onChange={(event) => setRecord({ ...record, title: event.target.value })} /></label></p>
      <IInputNumber name="copies" aria-label="Copies" value={record.copies} onChange={(copies) => setRecord((now) => ({ ...now, copies }))} />
    </IModal>
  )
}
