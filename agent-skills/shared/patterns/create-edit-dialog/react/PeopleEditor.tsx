// Create and edit a record in one dialog. Unsaved changes are never dropped without a question.
import { IAlert, IButton, IFormItem, IInput, IModal, ISpin } from '@ispa-tech/element-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'

type Person = { id?: number; name: string; email: string }
type Props = {
  list: () => Promise<Person[]>
  load: (id: number, signal: AbortSignal) => Promise<Person>
  save: (person: Person) => Promise<unknown>
}

const empty: Person = { name: '', email: '' }
const check = (person: Person) => ({
  name: person.name.trim() ? '' : 'Enter a name.',
  email: /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(person.email) ? '' : 'Enter an email address.',
})

export default function PeopleEditor({ list, load, save }: Props) {
  const [people, setPeople] = useState<Person[]>([])
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<number | null>(null)
  const [draft, setDraft] = useState<Person>(empty)
  const [original, setOriginal] = useState<Person>(empty)
  const [state, setState] = useState<'loading' | 'failed' | 'ready'>('ready')
  const [saving, setSaving] = useState(false)
  /** The same as `saving`, readable by a second press that comes before the redraw. */
  const busy = useRef(false)
  const [saveFailed, setSaveFailed] = useState(false)
  const [tried, setTried] = useState(false)
  const [asking, setAsking] = useState(false)
  const fields = useRef<HTMLDivElement>(null)
  const request = useRef(0)
  const [listError, setListError] = useState('')
  const listRequest = useRef(0)
  const controller = useRef<AbortController>(undefined)

  const dirty = open && state === 'ready' && JSON.stringify(draft) !== JSON.stringify(original)
  const problems = check(draft)

  /** A list that does not load is its own failure: after a save, the save is still done. */
  async function refresh(problem = 'The list did not load.') {
    const mine = ++listRequest.current
    setListError('')
    try {
      const answer = await list()
      if (mine === listRequest.current) setPeople(answer)
    } catch {
      if (mine === listRequest.current) setListError(problem)
    }
  }

  useEffect(() => {
    void refresh()
    return () => controller.current?.abort()
  }, [list])

  useEffect(() => {
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  // The dialog opens before the fields exist, so the focus is moved by hand.
  const focusFirst = () => fields.current?.querySelector('input')?.focus()
  useEffect(() => {
    if (open && state === 'ready') focusFirst()
  }, [open, state])

  async function start(id: number | null) {
    const mine = ++request.current
    controller.current?.abort()
    controller.current = new AbortController()
    setEditing(id)
    setOpen(true)
    setAsking(false)
    setSaveFailed(false)
    setTried(false)
    setState('loading')
    try {
      const record = id === null ? empty : await load(id, controller.current.signal)
      // Another record was opened, or the dialog closed, while this one loaded.
      if (mine !== request.current) return
      setDraft(record)
      setOriginal(record)
      setState('ready')
    } catch {
      if (mine === request.current) setState('failed')
    }
  }

  function close() {
    request.current++
    controller.current?.abort()
    setAsking(false)
    setOpen(false)
  }

  /** Cancel, the close button, Escape and the dark area all come here. */
  function requestClose() {
    if (busy.current) return
    if (dirty) setAsking(true)
    else close()
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (busy.current) return
    setTried(true)
    const wrong = (['name', 'email'] as const).find((key) => problems[key])
    if (wrong) return document.getElementById(`person-${wrong}`)?.focus()
    busy.current = true
    setSaving(true)
    setSaveFailed(false)
    try {
      await save(draft)
    } catch {
      // The dialog stays open and keeps what was typed.
      setSaveFailed(true)
      return
    } finally {
      busy.current = false
      setSaving(false)
    }
    close()
    await refresh('Saved, but the list did not reload.')
  }

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-lg font-semibold">People</h1>
        <IButton variant="primary" onClick={() => void start(null)}>
          New person
        </IButton>
      </div>
      {listError && (
        <IAlert variant="danger" action={<IButton onClick={() => void refresh()}>Retry</IButton>}>
          {listError}
        </IAlert>
      )}
      <ul className="divide-y divide-border">
        {people.map((person) => (
          <li key={person.id} className="flex items-center justify-between gap-2 py-2">
            <span className="min-w-0 wrap-break-word">{person.name}</span>
            <IButton aria-label={`Edit ${person.name}`} onClick={() => void start(person.id!)}>
              Edit
            </IButton>
          </li>
        ))}
      </ul>

      {/* Before the edit dialog, so that "Discard" closes this one first and the focus can leave the other. */}
      <IModal open={open && asking} title="Discard changes?" width={420} footer={null} onClose={() => setAsking(false)}>
        <p>What you typed has not been saved.</p>
        <div className="mt-4 flex justify-end gap-2">
          <IButton onClick={() => setAsking(false)}>Keep editing</IButton>
          <IButton danger onClick={close}>
            Discard
          </IButton>
        </div>
      </IModal>

      <IModal
        open={open}
        title={editing === null ? 'New person' : 'Edit person'}
        footer={null}
        onClose={requestClose}
        onAfterOpenChange={(shown) => shown && focusFirst()}
      >
        {!open ? null : state === 'loading' ? (
          <div className="py-8 text-center" role="status">
            <ISpin tip="Loading" />
          </div>
        ) : state === 'failed' ? (
          <div className="flex flex-col gap-3">
            <IAlert variant="danger">The record did not load.</IAlert>
            <div className="flex justify-end gap-2">
              <IButton onClick={close}>Cancel</IButton>
              <IButton variant="primary" onClick={() => void start(editing)}>
                Retry
              </IButton>
            </div>
          </div>
        ) : (
          <form noValidate onSubmit={(event) => void submit(event)}>
            {saveFailed && (
              <IAlert variant="danger" className="mb-4">
                Saving failed. Your changes are still here.
              </IAlert>
            )}
            <div ref={fields}>
              <IFormItem label="Name" htmlFor="person-name" required error={tried ? problems.name : ''}>
                <IInput id="person-name" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
              </IFormItem>
              <IFormItem label="Email" htmlFor="person-email" required error={tried ? problems.email : ''}>
                <IInput id="person-email" type="email" value={draft.email} onChange={(e) => setDraft({ ...draft, email: e.target.value })} />
              </IFormItem>
            </div>
            <div className="flex justify-end gap-2">
              <IButton onClick={requestClose}>Cancel</IButton>
              <IButton type="submit" variant="primary" loading={saving}>
                Save
              </IButton>
            </div>
          </form>
        )}
      </IModal>
    </section>
  )
}
