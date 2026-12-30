import '@ispa-tech/element-css/button.css'
import '@ispa-tech/element-css/input.css'
import '@ispa-tech/element-css/modal.css'
import { IButton, IInput, IModal } from '@ispa-tech/element-react'
import { useState } from 'react'

const wait = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms))

// A host theme may give every button a margin, which the compiled CSS leaves to the page.
const FLUSH = { margin: 0 }

export default function ModalBasic() {
  const [rename, setRename] = useState(false)
  const [name, setName] = useState('Liturgy')
  const [saved, setSaved] = useState('Nothing yet')
  const [drop, setDrop] = useState(false)
  const [list, setList] = useState(false)
  const [info, setInfo] = useState(false)
  const [outer, setOuter] = useState(false)
  const [inner, setInner] = useState(false)
  const [log, setLog] = useState('Nothing yet')

  async function save() {
    await wait(600)
    setSaved(`Saved ${name}`)
    setRename(false)
  }

  return (
    <div className="space-y-6 p-6">
      <section className="space-y-2" aria-labelledby="modal-basic">
        <h2 id="modal-basic" className="text-sm font-semibold">Rename with OK and Cancel</h2>
        <p className="text-sm text-ink-muted">OK keeps a spinner while the save runs. Escape, Cancel, the close button and the dark area all cancel.</p>
        <div className="flex flex-wrap items-center gap-3">
          <div style={{ display: 'flex', gap: 12 }} data-gate-target>
            <IButton style={FLUSH} onClick={() => setRename(true)}>Rename tag</IButton>
            <IButton style={FLUSH} onClick={() => setDrop(true)}>Delete tag</IButton>
          </div>
          <span className="text-sm text-ink-muted" data-testid="saved">{`Last result: ${saved}`}</span>
        </div>
        <IModal open={rename} title="Rename the tag" okText="Save" onOk={save} onCancel={() => setLog('Rename cancelled')} onClose={() => setRename(false)}>
          <label className="block text-sm" htmlFor="tag-name">Name</label>
          <IInput id="tag-name" value={name} onChange={(event) => setName(event.target.value)} />
        </IModal>
        <IModal open={drop} title="Delete the tag" okText="Delete" okType="danger" cancelText="Keep" onOk={() => setDrop(false)} onClose={() => setDrop(false)}>
          <p>Posts keep their other tags.</p>
        </IModal>
      </section>

      <section className="space-y-2" aria-labelledby="modal-options">
        <h2 id="modal-options" className="text-sm font-semibold">Centered, no footer, mask that does not close</h2>
        <div className="flex flex-wrap gap-3">
          <IButton onClick={() => setInfo(true)}>Centered notice</IButton>
          <IButton onClick={() => setList(true)}>Pinned dialog</IButton>
        </div>
        <IModal open={info} onClose={() => setInfo(false)} title="Maintenance tonight" centered footer={null} width={420}>
          <p>The site is read-only from 22:00 to 23:00.</p>
        </IModal>
        <IModal open={list} onClose={() => setList(false)} title="Pinned dialog" maskClosable={false} keyboard={false} okText="Understood" onOk={() => setList(false)}>
          <p>Only the Understood button closes this one.</p>
        </IModal>
      </section>

      <section className="space-y-2" aria-labelledby="modal-nested">
        <h2 id="modal-nested" className="text-sm font-semibold">A modal opened from a modal</h2>
        <IButton onClick={() => setOuter(true)}>Open first</IButton>
        <IModal open={outer} onClose={() => setOuter(false)} title="First dialog" footer={null}>
          <p className="mb-3">The second dialog stacks on top; Escape closes it first.</p>
          <IButton onClick={() => setInner(true)}>Open second</IButton>
          <IModal open={inner} onClose={() => setInner(false)} title="Second dialog" okText="Done" onOk={() => setInner(false)}>
            <p>On top of the first.</p>
          </IModal>
        </IModal>
        <p className="text-sm text-ink-muted" data-testid="log">{`Last event: ${log}`}</p>
      </section>
    </div>
  )
}
