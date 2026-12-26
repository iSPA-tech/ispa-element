import { IDescriptions } from '@ispa-tech/element-react-native'

const order = [
  { label: 'Order', value: '#20418' },
  { label: 'Customer', value: 'Linh Tran' },
  { label: 'Total', value: '$86.50' },
  { label: 'Address', value: '12 Le Loi Street, Hue', span: 2 },
]

export default function DescriptionsExample() {
  return <IDescriptions bordered items={order} />
}
