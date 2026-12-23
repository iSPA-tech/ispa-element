import '@ispa-tech/element-css/skeleton.css'
import { ISkeleton } from '@ispa-tech/element-react'

export default function SkeletonLines() {
  return (
    <div className="max-w-xl space-y-6 p-6">
      <ISkeleton data-gate-target style={{ width: 400, maxWidth: '100%' }} />
      <ISkeleton avatar lines={2} data-gate-target style={{ width: 400, maxWidth: '100%' }} />
    </div>
  )
}
