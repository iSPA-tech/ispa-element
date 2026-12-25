import '@ispa-tech/element-css/badge.css'
import '@ispa-tech/element-css/button.css'
import '@ispa-tech/element-css/popconfirm.css'
import { IBadge, IButton, IPopconfirm } from '@ispa-tech/element-react'
import { useState } from 'react'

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
                <IButton size="sm" variant="danger" aria-label={`Delete ${tag}`}>Delete</IButton>
              </IPopconfirm>
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-2" aria-labelledby="popconfirm-async">
        <h2 id="popconfirm-async" className="text-sm font-semibold">A promise keeps OK busy; disabled opens nothing</h2>
        <div className="flex flex-wrap gap-3">
          <IPopconfirm title="Rotate the gateway secret?" placement="bottomLeft" onConfirm={rotate}>
            <IButton size="sm">Rotate secret</IButton>
          </IPopconfirm>
          <IPopconfirm title="Never asked" disabled>
            <IButton size="sm" onClick={() => setLog('Ran without asking')}>Run without asking</IButton>
          </IPopconfirm>
        </div>
        <p className="text-sm text-ink-muted" data-testid="log">{`Last answer: ${log}`}</p>
      </section>
    </div>
  )
}
