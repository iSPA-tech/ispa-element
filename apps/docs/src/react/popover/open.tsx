import '@ispa-tech/element-css/popover.css'
import { IPopover } from '@ispa-tech/element-react'

export default function PopoverOpen() {
  return (
    <div className="p-6">
      {/* A fixed anchor: the panel stands in the same place on a page with and without Tailwind. */}
      <IPopover open title="Columns" placement="bottomLeft" content="Choose which columns the table shows." data-gate-target>
        <div style={{ position: 'fixed', left: 24, top: 24, width: 80, height: 32 }} />
      </IPopover>
    </div>
  )
}
