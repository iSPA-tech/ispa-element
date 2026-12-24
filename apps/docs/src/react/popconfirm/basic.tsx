import '@ispa-tech/element-css/badge.css'
import '@ispa-tech/element-css/popconfirm.css'
import { IBadge, IPopconfirm } from '@ispa-tech/element-react'
import { useState } from 'react'
import { DemoButton } from '../demo'

const wait = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms))

export default function PopconfirmBasic() {
  const [tags, setTags] = useState(['Featured', 'Liturgy', 'Youth'])
  const [log, setLog] = useState('Nothing yet')

  async function rotate() {
    await wait(600)
    setLog('Secret rotated')
  }

  return (
    <div className="space-y-6 p-6">
      <section className="space-y-2" aria-labelledby="popconfirm-basic">
        <h2 id="popconfirm-basic" className="text-sm font-semibold">Confirm beside the button</h2>
        <p className="text-sm text-ink-muted">The focus moves to OK, so Enter confirms. Escape closes and returns the focus.</p>
        <ul className="space-y-2 pt-16">
          {tags.map((tag) => (
            <li key={tag} className="flex items-center gap-3">
              <IBadge variant="primary" data-gate-target>{tag}</IBadge>
              <IPopconfirm
                title={`Delete the tag “${tag}”?`}
                description="Posts keep their other tags."
                okText="Delete"
                cancelText="Keep"
                danger
                onConfirm={() => {
                  setTags((all) => all.filter((entry) => entry !== tag))
                  setLog(`Deleted ${tag}`)
                }}
                onCancel={() => setLog(`Kept ${tag}`)}
              >
                <DemoButton look="danger" aria-label={`Delete ${tag}`}>Delete</DemoButton>
              </IPopconfirm>
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-2" aria-labelledby="popconfirm-async">
        <h2 id="popconfirm-async" className="text-sm font-semibold">A promise keeps OK busy; disabled opens nothing</h2>
        <div className="flex flex-wrap gap-3">
          <IPopconfirm title="Rotate the gateway secret?" placement="bottomLeft" onConfirm={rotate}>
            <DemoButton>Rotate secret</DemoButton>
          </IPopconfirm>
          <IPopconfirm title="Never asked" disabled>
            <DemoButton onClick={() => setLog('Ran without asking')}>Run without asking</DemoButton>
          </IPopconfirm>
        </div>
        <p className="text-sm text-ink-muted" data-testid="log">{`Last answer: ${log}`}</p>
      </section>
    </div>
  )
}
