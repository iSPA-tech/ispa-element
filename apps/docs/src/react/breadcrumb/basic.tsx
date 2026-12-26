import '@ispa-tech/element-css/breadcrumb.css'
import { IBreadcrumb } from '@ispa-tech/element-react'

const trail = [
  { label: 'Home', href: '/' },
  { label: 'Training', href: '/training' },
  { label: 'Foundation course', href: '/training/foundation' },
  { label: 'Lesson 1: A long lesson title that must be cut with an ellipsis instead of pushing the page sideways' },
]

export default function BreadcrumbBasic() {
  return (
    <div className="grid max-w-3xl gap-6 p-6">
      <IBreadcrumb data-gate-target items={trail} />
      <IBreadcrumb data-gate-target items={trail} separator="slash" />
      <IBreadcrumb items={trail} label="You are here" />
    </div>
  )
}
