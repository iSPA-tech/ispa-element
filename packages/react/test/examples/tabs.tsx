import '@ispa-tech/element-css/tokens.css'
import '@ispa-tech/element-css/tabs.css'
import { ITabs } from '@ispa-tech/element-react'

const items = [{ key: 'overview', label: 'Overview', children: 'Overview body.' }, { key: 'details', label: 'Details', children: 'Details body.' }]

export default function Example() {
  return <ITabs items={items} defaultActiveKey="details" aria-label="Report" />
}
