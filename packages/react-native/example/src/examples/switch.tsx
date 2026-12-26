import { ISwitch } from '@ispa-tech/element-react-native'
import { useState } from 'react'

export default function SwitchExample() {
  const [alerts, setAlerts] = useState(true)

  // Pass `loading` while the setting is being saved.
  return <ISwitch title="Stock alerts" desc="A message when a product runs low" float="right" value={alerts} onChange={setAlerts} />
}
