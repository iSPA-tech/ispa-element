import '@ispa-tech/element-css/button.css'
import '@ispa-tech/element-css/modal.css'
import { IModal } from '@ispa-tech/element-react'
import { useEffect, useState } from 'react'

const waiting: { fulfil: () => void; reject: (reason: Error) => void }[] = []

export default function Modal() {
  const [open, setOpen] = useState(false)
  const [presses, setPresses] = useState(0)
  const [cancels, setCancels] = useState(0)
  // The test answers the oldest OK that still waits, and opens or closes from a script.
  useEffect(() => void Object.assign(window, {
    answerOk: () => waiting.shift()!.fulfil(),
    rejectOk: () => waiting.shift()!.reject(new Error('Not saved')),
    setOpen,
  }), [])
  const onOk = () => {
    setPresses((count) => count + 1)
    return new Promise<void>((fulfil, reject) => waiting.push({ fulfil, reject })).then(() => setOpen(false))
  }
  const onClose = () => {
    setCancels((count) => count + 1)
    setOpen(false)
  }
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>Open</button>
      <p>OK pressed: <output>{presses}</output></p>
      <p>Open: <span data-testid="bound">{String(open)}</span></p>
      <p>Asked to close: <span data-testid="cancels">{cancels}</span></p>
      <IModal open={open} title="Rename" onOk={onOk} onClose={onClose}>Text</IModal>
    </>
  )
}
