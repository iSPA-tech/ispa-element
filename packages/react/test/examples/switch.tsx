import '@ispa-tech/element-css/tokens.css'
import '@ispa-tech/element-css/switch.css'
import { ISwitch } from '@ispa-tech/element-react'
import { useState } from 'react'

export default function Example() {
  const [on, setOn] = useState(true)
  return <ISwitch value={on} onChange={setOn} title="Two-step sign-in" desc="Ask for a code after the password." />
}
