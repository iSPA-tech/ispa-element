import { IChipGroup, type IChipValue } from '@ispa-tech/element-react-native'
import { useState } from 'react'

const categories = [
  { value: 'all', label: 'All', count: 48 },
  { value: 'coffee', label: 'Coffee', count: 12 },
  { value: 'tea', label: 'Tea', count: 9 },
  { value: 'bakery', label: 'Bakery', count: 27 },
]

export default function ChipGroupExample() {
  const [category, setCategory] = useState<IChipValue | IChipValue[]>('all')

  // Add `multiple` to choose several; the value is then an array.
  return <IChipGroup label="Category" options={categories} value={category} onChange={setCategory} />
}
