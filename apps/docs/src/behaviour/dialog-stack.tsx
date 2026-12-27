import '@ispa-tech/element-css/action-bar.css'
import '@ispa-tech/element-css/button.css'
import '@ispa-tech/element-css/modal.css'
import { IActionBar, IModal } from '@ispa-tech/element-react'
import { useEffect, useState } from 'react'
import { expose, type Name } from './dialog-stack.ts'

export default function DialogStack() {
  const [open, setOpen] = useState({ a: false, b: false, c: false })
  const [bar, setBar] = useState(false)
  const set = (names: Name[], on: boolean) => setOpen((now) => ({ ...now, ...Object.fromEntries(names.map((name) => [name, on])) }))
  useEffect(() => expose({ show: (...names) => set(names, true), shut: (...names) => set(names, false), bar: setBar }), [])
  return (
    <>
      <section aria-label="Area"><button type="button" onClick={() => set(['a'], true)}>Open A</button></section>
      <IModal open={open.a} title="Dialog A" onClose={() => set(['a'], false)}>
        <input aria-label="Name" /> <button type="button" onClick={() => set(['b'], true)}>Open B</button>
      </IModal>
      <IModal open={open.b} title="Dialog B" onClose={() => set(['b'], false)}>
        <input aria-label="Name" /> <button type="button" onClick={() => set(['c'], true)}>Open C</button>
      </IModal>
      <IModal open={open.c} title="Dialog C" onClose={() => set(['c'], false)}><input aria-label="Name" /></IModal>
      <IActionBar open={bar} actions={<button type="button" onClick={() => setBar(false)}>Discard</button>} />
    </>
  )
}
