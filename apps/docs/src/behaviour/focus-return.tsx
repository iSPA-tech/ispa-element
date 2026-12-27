import '@ispa-tech/element-css/button.css'
import '@ispa-tech/element-css/modal.css'
import '@ispa-tech/element-css/popconfirm.css'
import '@ispa-tech/element-css/popover.css'
import '@ispa-tech/element-css/spin.css'
import '@ispa-tech/element-css/switch.css'
import { IModal, IPopconfirm, IPopover, ISpin, ISwitch } from '@ispa-tech/element-react'
import { useEffect, useState } from 'react'
import { expose, how } from './focus-return.ts'

const kind = how()

export default function FocusReturn() {
  const [dialog, setDialog] = useState(false)
  const [save, setSave] = useState(false)
  const [loading, setLoading] = useState(false)
  const [panel, setPanel] = useState(false)
  const [on, setOn] = useState(false)
  const [saving, setSaving] = useState(false)
  useEffect(() => expose({ load: setLoading, busy: setSaving }), [])
  return (
    <>
      <button type="button">Elsewhere</button>
      <IPopover
        trigger="click"
        open={panel}
        onOpenChange={setPanel}
        content={
          <>
            <button type="button" onClick={() => (setPanel(false), setDialog(true))}>Close and open</button>
            <button type="button" onClick={() => setDialog(true)}>Open over it</button>
          </>
        }
      >
        <button type="button">Panel</button>
      </IPopover>
      <IPopconfirm title="Really?" onConfirm={() => setDialog(true)}>
        <button type="button">Question</button>
      </IPopconfirm>
      <section aria-label="Area">
        <ISpin spinning={kind === 'spin' && loading}>
          {!(kind === 'removed' && loading) && (
            <button type="button" disabled={kind === 'disabled' && loading} onClick={() => setSave(true)}>Inside</button>
          )}
        </ISpin>
      </section>
      <form>
        <ISwitch name="notify" value={on} title="Notify" textOn="Text on" textOff="Text off" loading={saving} onChange={(value) => (setOn(value), setSaving(true))} />
      </form>
      <IModal open={dialog} title="Dialog" onOk={() => setDialog(false)} onClose={() => setDialog(false)}>
        <input aria-label="Name" />
      </IModal>
      <IModal open={save} title="Save" onOk={() => (setSave(false), setLoading(true))} onClose={() => setSave(false)}>
        <input aria-label="Reason" />
      </IModal>
    </>
  )
}
