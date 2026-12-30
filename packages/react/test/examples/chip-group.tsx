import '@ispa-tech/element-css/tokens.css'
import '@ispa-tech/element-css/chip-group.css'
import '@ispa-tech/element-css/chip-group-item.css'
import { IChipGroup } from '@ispa-tech/element-react'
import { useState } from 'react'

const options = [{ value: 'cafe', label: 'Café', count: 12 }, { value: 'park', label: 'Park', count: 4 }]

export default function Example() {
  const [kinds, setKinds] = useState<string | number | Array<string | number>>(['cafe'])
  return <IChipGroup value={kinds} onChange={setKinds} options={options} multiple label="Kind of place" />
}
