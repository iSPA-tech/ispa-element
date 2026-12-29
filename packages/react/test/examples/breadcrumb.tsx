import '@ispa-tech/element-css/tokens.css'
import '@ispa-tech/element-css/breadcrumb.css'
import { IBreadcrumb } from '@ispa-tech/element-react'

const items = [{ label: 'Home', href: '/' }, { label: 'Products', href: '/products' }, { label: 'Desk lamp' }]

export default function Example() {
  return <IBreadcrumb items={items} />
}
