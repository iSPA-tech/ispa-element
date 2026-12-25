import '@ispa-tech/element-css/tag.css'
import { ITag } from '@ispa-tech/element-react'
import { useState } from 'react'

const palette = ['magenta', 'red', 'volcano', 'orange', 'gold', 'lime', 'green', 'cyan', 'blue', 'geekblue', 'purple', 'pink']
// Inline styles: the page of the `hostile` check has no utilities.
const ROW = { display: 'flex', flexWrap: 'wrap', rowGap: 8 } as const

export default function TagBasic() {
  const [tags, setTags] = useState(['Draft', 'Needs review', 'Scheduled'])

  return (
    <div className="space-y-6 p-6">
      <section className="space-y-2" aria-labelledby="tag-states">
        <h2 id="tag-states" className="text-sm font-semibold">States</h2>
        <div style={ROW} data-gate-target>
          <ITag>Default</ITag>
          <ITag color="success">Published</ITag>
          <ITag color="processing">Sending</ITag>
          <ITag color="warning">Expires soon</ITag>
          <ITag color="error">Failed</ITag>
          <ITag color="success" bordered={false}>No border</ITag>
        </div>
      </section>

      <section className="space-y-2" aria-labelledby="tag-palette">
        <h2 id="tag-palette" className="text-sm font-semibold">Palette names</h2>
        <div style={ROW} data-gate-target>
          {palette.map((name) => (
            <ITag key={name} color={name}>{name}</ITag>
          ))}
        </div>
      </section>

      <section className="space-y-2" aria-labelledby="tag-custom">
        <h2 id="tag-custom" className="text-sm font-semibold">Custom colours</h2>
        <p className="text-sm text-ink-muted">The text is black or white, whichever reads better on the fill.</p>
        <div style={ROW} data-gate-target>
          <ITag color="#1e3a8a">#1e3a8a</ITag>
          <ITag color="#ffd700">#ffd700</ITag>
          <ITag color="#22c55e">#22c55e</ITag>
          <ITag color="rgb(220, 38, 38)">rgb(220, 38, 38)</ITag>
        </div>
      </section>

      <section className="space-y-2" aria-labelledby="tag-close">
        <h2 id="tag-close" className="text-sm font-semibold">Closable</h2>
        <div style={ROW} data-gate-target>
          {tags.map((tag) => (
            <ITag key={tag} color="blue" closable onClose={() => setTags((list) => list.filter((t) => t !== tag))}>{tag}</ITag>
          ))}
        </div>
        <p className="text-sm text-ink-muted" data-testid="left">{`Tags left: ${tags.length}`}</p>
      </section>
    </div>
  )
}
