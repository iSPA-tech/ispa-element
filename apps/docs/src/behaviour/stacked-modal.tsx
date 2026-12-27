import '@ispa-tech/element-css/button.css'
import '@ispa-tech/element-css/modal.css'
import { IModal } from '@ispa-tech/element-react'
import { useEffect, useRef, useState } from 'react'
import { expose, held, lowerFirst } from './stacked-modal.ts'

const { hold, answerOk, rejectOk } = held()

export default function StackedModal() {
  const [a, setA] = useState(false)
  const [b, setB] = useState(false)
  const [mounted, setMounted] = useState(true)
  const [presses, setPresses] = useState(0)
  const [oks, setOks] = useState(0)
  // An answer closes only the B that asked for it.
  const visit = useRef(0)
  useEffect(() => void (b || visit.current++), [b])
  useEffect(() => expose({ answerOk, rejectOk, setA, setB, closeBoth: () => (setA(false), setB(false)), unmount: () => setMounted(false) }), [])
  const save = () => {
    setOks((count) => count + 1)
    const asked = visit.current
    return hold().then(() => void (visit.current === asked && setB(false)))
  }
  const lower = (
    <IModal key="a" open={a} title="Modal A" onOk={() => setA(false)} onClose={() => setA(false)}>
      <input aria-label="Name" />
      <button type="button" onClick={() => setB(true)}>Open B</button>
    </IModal>
  )
  const upper = (
    <IModal key="b" open={b} title="Modal B" onOk={save} onClose={() => setB(false)}>
      <input aria-label="Reason" />
    </IModal>
  )
  return (
    <>
      <button type="button" onClick={() => setA(true)}>Open A</button>
      <button type="button" onClick={() => setPresses((count) => count + 1)}>Count</button>
      <p>Pressed: <span data-testid="presses">{presses}</span></p>
      <p>OK of B: <output>{oks}</output></p>
      {mounted && (lowerFirst() ? [lower, upper] : [upper, lower])}
    </>
  )
}
