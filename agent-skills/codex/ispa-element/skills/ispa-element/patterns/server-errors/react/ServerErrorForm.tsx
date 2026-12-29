// Show the field errors of a 422 answer. React has no form component: a native form holds IFormItem fields.
import { IAlert, IButton, IFormItem, IInput } from '@ispa-tech/element-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'

type Values = { name: string; email: string }
/** The body of a Laravel 422 answer. */
type Invalid = { message?: string; errors?: Record<string, string[]> }
type Props = { save: (values: Values) => Promise<unknown> }

const required: Record<keyof Values, string> = { name: 'Enter a name.', email: 'Enter an email address.' }

export default function ServerErrorForm({ save }: Props) {
  const [values, setValues] = useState<Values>({ name: '', email: '' })
  const [tried, setTried] = useState(false)
  /** One message per field, with the value it is about: an edited value makes it stale. */
  const [server, setServer] = useState<Record<string, { value: string; message: string }>>({})
  const [summary, setSummary] = useState('')
  const [saved, setSaved] = useState(false)
  const [saving, setSaving] = useState(false)
  const busy = useRef(false)
  const form = useRef<HTMLFormElement>(null)

  const error = (field: keyof Values) => {
    if (tried && !values[field].trim()) return required[field]
    return server[field]?.value === values[field] ? server[field].message : ''
  }

  // After the messages are on screen.
  useEffect(() => {
    if (Object.keys(server).length) form.current?.querySelector<HTMLInputElement>('[aria-invalid="true"]')?.focus()
  }, [server])

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (busy.current) return
    setTried(true)
    const missing = (['name', 'email'] as const).find((field) => !values[field].trim())
    if (missing) return document.getElementById(missing)?.focus()
    busy.current = true
    setSaving(true)
    setSaved(false)
    setSummary('')
    setServer({})
    const sent = { ...values }
    try {
      await save(sent)
      setSaved(true)
    } catch (failure) {
      const body = failure as Invalid
      const fields = Object.entries(body.errors ?? {})
      setServer(Object.fromEntries(fields.map(([field, list]) => [field, { value: sent[field as keyof Values], message: list[0] ?? '' }])))
      // Errors of fields that are not on screen would be invisible, so they join the summary.
      const hidden = fields.filter(([field]) => !(field in sent)).map(([, list]) => list[0])
      setSummary([fields.length ? 'Check the marked fields.' : (body.message ?? 'Saving failed.'), ...hidden].join(' '))
    } finally {
      busy.current = false
      setSaving(false)
    }
  }

  return (
    <form ref={form} noValidate onSubmit={(event) => void submit(event)}>
      {summary && (
        <IAlert variant="danger" className="mb-4">
          {summary}
        </IAlert>
      )}
      <IFormItem label="Name" htmlFor="name" required error={error('name')}>
        <IInput id="name" value={values.name} onChange={(e) => setValues({ ...values, name: e.target.value })} />
      </IFormItem>
      <IFormItem label="Email" htmlFor="email" required error={error('email')}>
        <IInput id="email" type="email" value={values.email} onChange={(e) => setValues({ ...values, email: e.target.value })} />
      </IFormItem>
      <IButton type="submit" variant="primary" loading={saving}>
        Save
      </IButton>
      <p role="status" className="mt-2 text-sm text-success">
        {saved ? 'Saved.' : ''}
      </p>
    </form>
  )
}
