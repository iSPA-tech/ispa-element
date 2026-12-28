import '@ispa-tech/element-css/button.css'
import '@ispa-tech/element-css/date-picker.css'
import '@ispa-tech/element-css/modal.css'
import '@ispa-tech/element-css/picker.css'
import '@ispa-tech/element-css/picker-calendar.css'
import '@ispa-tech/element-css/picker-cell.css'
import '@ispa-tech/element-css/picker-option.css'
import '@ispa-tech/element-css/picker-panel.css'
import '@ispa-tech/element-css/picker-time.css'
import '@ispa-tech/element-css/popover.css'
import '@ispa-tech/element-css/time-picker.css'
import '@ispa-tech/element-css/tooltip.css'
import { IDatePicker, IModal, IPopover, ITimePicker, ITooltip } from '@ispa-tech/element-react'
import { useEffect, useState } from 'react'
import { expose } from './escape-order.ts'

export default function EscapeOrder() {
  const [dialog, setDialog] = useState(false)
  useEffect(() => expose({ show: setDialog }), [])
  return (
    <>
      <IPopover trigger="click" content={<button type="button" onClick={() => setDialog(true)}>Open over it</button>}>
        <button type="button">Panel</button>
      </IPopover>
      <IDatePicker aria-label="Day" />
      <ITimePicker aria-label="Hour" />
      <p>
        <ITooltip title="A hint">
          <button type="button">Hint</button>
        </ITooltip>
      </p>
      <IModal open={dialog} title="Dialog" onOk={() => setDialog(false)} onClose={() => setDialog(false)}>
        <input aria-label="Name" />
        <IPopover trigger="click" content={<button type="button">Inside the dialog</button>}>
          <button type="button">Inner</button>
        </IPopover>
      </IModal>
    </>
  )
}
