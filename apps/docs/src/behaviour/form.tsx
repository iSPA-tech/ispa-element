import '@ispa-tech/element-css/button.css'
import { IButton } from '@ispa-tech/element-react'
import { useState } from 'react'

export default function Form() {
  const [loading, setLoading] = useState(false)
  return (
    <>
      <form action="/behaviour-sent" target="sink">
        <input name="title" aria-label="Title" />
        <IButton type="submit">Draft</IButton>
        <IButton type="submit" loading={loading} onClick={() => setLoading(true)}>Publish</IButton>
      </form>
      <button type="button" onClick={() => setLoading(true)}>Start loading</button>
      <button type="button" onClick={() => setLoading(false)}>Stop loading</button>
    </>
  )
}
