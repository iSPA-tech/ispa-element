import { ICollapse } from '@ispa-tech/element-react-native'
import { useState } from 'react'

const questions = [
  { key: 'shipping', header: 'Shipping', content: 'Orders placed before 2 pm leave the same day.' },
  { key: 'returns', header: 'Returns', extra: '30 days', content: 'Bring the receipt to any shop.' },
  { key: 'payment', header: 'Payment', content: 'Card, bank transfer or cash on delivery.' },
]

export default function CollapseExample() {
  const [open, setOpen] = useState(['shipping'])

  return <ICollapse accordion items={questions} value={open} onChange={setOpen} />
}
