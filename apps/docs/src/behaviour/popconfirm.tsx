import '@ispa-tech/element-css/popconfirm.css'
import { IPopconfirm } from '@ispa-tech/element-react'
import { useEffect, useState } from 'react'

const waiting: { fulfil: () => void; reject: (reason: Error) => void }[] = []

// The component does not send the form around it: the form is there to show that nothing sends it.
export default function Popconfirm() {
  const [oks, setOks] = useState(0)
  // The test answers the oldest OK that still waits.
  useEffect(() => void Object.assign(window, {
    answerOk: () => waiting.shift()!.fulfil(),
    rejectOk: () => waiting.shift()!.reject(new Error('Not deleted')),
  }), [])
  const hold = () => {
    setOks((count) => count + 1)
    return new Promise<void>((fulfil, reject) => waiting.push({ fulfil, reject }))
  }
  return (
    <>
      <form action="/behaviour-sent" target="sink">
        <input name="title" aria-label="Title" />
        <IPopconfirm title="Delete this post?" onConfirm={hold}>
          <button type="button">Delete</button>
        </IPopconfirm>
      </form>
      {/* A destructive question, outside the form. */}
      <IPopconfirm title="Remove this post?" danger onConfirm={hold}>
        <button type="button">Remove</button>
      </IPopconfirm>
      <p>OK answered: <output>{oks}</output></p>
    </>
  )
}
