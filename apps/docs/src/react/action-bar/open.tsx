import '@ispa-tech/element-css/action-bar.css'
import { IActionBar } from '@ispa-tech/element-react'

export default function ActionBarOpen() {
  return (
    <div className="p-6">
      <IActionBar open data-gate-target style={{ width: 480 }} />
    </div>
  )
}
