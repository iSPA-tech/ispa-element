import { IToggleButton } from '@ispa-tech/element-react-native'
import { useState } from 'react'

export default function ToggleButtonExample() {
  const [liked, setLiked] = useState(false)

  // Without `alignSelf` it is as wide as the column around it.
  return <IToggleButton style={{ alignSelf: 'flex-start' }} label="Like" pressed={liked} count={liked ? 128 : 127} onChange={setLiked} />
}
