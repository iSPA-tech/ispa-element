import { IRatingSummary } from '@ispa-tech/element-react-native'
import { useState } from 'react'

const reviews = { 5: 150, 4: 44, 3: 12, 2: 5, 1: 3 }

export default function RatingSummaryExample() {
  const [star, setStar] = useState<number | null>(null)

  // With `filterable`, a press on a row picks the reviews to list.
  return <IRatingSummary average={4.6} count={214} distribution={reviews} filterable value={star} onChange={setStar} />
}
