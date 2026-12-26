import { ITabs } from '@ispa-tech/element-react-native'
import { useState } from 'react'

const sections = [
  { key: 'details', label: 'Details', children: 'Arabica beans, roasted in small batches every week.' },
  { key: 'stock', label: 'Stock', children: '42 bags in the shop, 120 in the warehouse.' },
  { key: 'reviews', label: 'Reviews', children: '4.7 out of 5 from 86 reviews.' },
]

export default function TabsExample() {
  const [tab, setTab] = useState('details')

  return <ITabs label="Product" items={sections} activeKey={tab} onChange={setTab} />
}
