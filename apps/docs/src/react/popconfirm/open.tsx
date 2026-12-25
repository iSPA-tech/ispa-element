import '@ispa-tech/element-css/popconfirm.css'
import { IPopconfirm } from '@ispa-tech/element-react'

export default function PopconfirmOpen() {
  return (
    <div className="p-6">
      {/* A fixed anchor: the panel stands in the same place on a page with and without Tailwind. */}
      <IPopconfirm open danger placement="bottomLeft" title="Delete the tag?" description="Posts keep their other tags." okText="Delete" cancelText="Keep" data-gate-target>
        <div style={{ position: 'fixed', left: 24, top: 24, width: 80, height: 32 }} />
      </IPopconfirm>
    </div>
  )
}
