import '@ispa-tech/element-css/action-bar.css'
import '@ispa-tech/element-css/button.css'
import '@ispa-tech/element-css/modal.css'
import '@ispa-tech/element-css/date-picker.css'
import '@ispa-tech/element-css/picker.css'
import '@ispa-tech/element-css/picker-calendar.css'
import '@ispa-tech/element-css/picker-cell.css'
import '@ispa-tech/element-css/picker-option.css'
import '@ispa-tech/element-css/picker-panel.css'
import '@ispa-tech/element-css/picker-time.css'
import '@ispa-tech/element-css/popover.css'
import '@ispa-tech/element-css/select.css'
import '@ispa-tech/element-css/time-picker.css'
import { IActionBar, IDatePicker, IModal, IPopover, ISelect, ITimePicker } from '@ispa-tech/element-react'
import { useEffect, useState } from 'react'
import { expose, type Name } from './dialog-stack.ts'

export default function DialogStack() {
  const [open, setOpen] = useState({ a: false, b: false, c: false })
  const [gone, setGone] = useState<Name[]>([])
  const [day, setDay] = useState<Date | null>(null)
  const [hour, setHour] = useState<Date | null>(null)
  const [bar, setBar] = useState(false)
  const set = (names: Name[], on: boolean) => setOpen((now) => ({ ...now, ...Object.fromEntries(names.map((name) => [name, on])) }))
  useEffect(() => expose({ show: (...names) => set(names, true), shut: (...names) => set(names, false), drop: (name) => setGone((now) => [...now, name]), bar: setBar }), [])
  return (
    <>
      <section aria-label="Area"><button type="button" onClick={() => set(['a'], true)}>Open A</button></section>
      {!gone.includes('a') && <IModal open={open.a} title="Dialog A" onClose={() => set(['a'], false)}>
        <input aria-label="Name" /> <button type="button" onClick={() => set(['b'], true)}>Open B</button>
      </IModal>}
      {!gone.includes('b') && <IModal open={open.b} title="Dialog B" onClose={() => set(['b'], false)}>
        <input aria-label="Name" /> <button type="button" onClick={() => set(['c'], true)}>Open C</button>
        <IPopover trigger="click" content={<button type="button">In the panel</button>}><button type="button">Panel</button></IPopover>
        <ISelect aria-label="Colour" options={[{ value: 'red', label: 'Red' }, { value: 'blue', label: 'Blue' }]} />
        <IDatePicker aria-label="Day" value={day} onChange={setDay} />
        <ITimePicker aria-label="Hour" value={hour} onChange={setHour} />
      </IModal>}
      {!gone.includes('c') && <IModal open={open.c} title="Dialog C" onClose={() => set(['c'], false)}><input aria-label="Name" /></IModal>}
      <IActionBar open={bar} actions={<button type="button" onClick={() => setBar(false)}>Discard</button>} />
    </>
  )
}
