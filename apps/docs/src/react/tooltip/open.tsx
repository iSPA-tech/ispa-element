import '@ispa-tech/element-css/tooltip.css'
import { ITooltip } from '@ispa-tech/element-react'

export default function TooltipOpen() {
  return (
    <div className="p-6">
      {/* A fixed anchor: the tooltip stands in the same place on a page with and without Tailwind. */}
      <ITooltip open title="Copy the link to this post" placement="bottomLeft" data-gate-target>
        <div style={{ position: 'fixed', left: 24, top: 24, width: 80, height: 32 }} />
      </ITooltip>
    </div>
  )
}
