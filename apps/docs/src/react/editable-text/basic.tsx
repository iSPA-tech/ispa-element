import '@ispa-tech/element-css/editable-text.css'
import { IEditableText } from '@ispa-tech/element-react'
import { useState } from 'react'

// A save that takes a moment, and refuses a name that contains "taken".
const refusal = (value: string) => new Promise<string | undefined>((resolve) => setTimeout(() => resolve(value.includes('taken') ? 'That name is already taken' : undefined), 400))

export default function EditableTextBasic() {
  const [name, setName] = useState('Spring campaign')
  const [title, setTitle] = useState('')

  const save = async (value: string) => {
    const error = await refusal(value)
    if (!error) setName(value)
    return error
  }

  return (
    <div className="grid max-w-md gap-8 p-6">
      <div>
        <p className="text-xs font-medium text-ink-muted">Project</p>
        {/* The same font as the classes, inline: the page of the `hostile` check has no utilities. */}
        <IEditableText
          value={name}
          label="Project name"
          className="text-lg font-semibold text-ink"
          style={{ fontSize: 18, lineHeight: '28px', fontWeight: 600, color: 'var(--color-ink)' }}
          onSave={save}
          data-gate-target
        />
      </div>
      <div>
        <p className="text-xs font-medium text-ink-muted">Title with no save step</p>
        <IEditableText value={title} onSave={setTitle} label="Page title" as="h2" placeholder="Untitled page" className="text-xl font-semibold text-ink" />
      </div>
    </div>
  )
}
