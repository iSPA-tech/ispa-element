import '@ispa-tech/element-css/tokens.css'
import '@ispa-tech/element-css/input.css'
import { IInput } from '@ispa-tech/element-react'
import { useState } from 'react'

export default function Example() {
  const [name, setName] = useState('Ada')
  return (
    <>
      <label htmlFor="name">Name</label>
      <IInput id="name" value={name} onChange={(event) => setName(event.target.value)} />
    </>
  )
}
