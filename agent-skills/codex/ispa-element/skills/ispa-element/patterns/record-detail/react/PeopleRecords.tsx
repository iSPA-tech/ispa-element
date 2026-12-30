// A table and one dialog for a record: view, edit, delete. The focus stays in the table when the row is gone.
import { IAlert, IButton, IFormItem, IInput, IModal, IPopconfirm, ITable, type ITableColumn } from '@ispa-tech/element-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'

type Person = { id: number; name: string; email: string }
type Props = {
  list: () => Promise<Person[]>
  save: (person: Person) => Promise<unknown>
  remove: (id: number) => Promise<unknown>
}

const check = (person: Person) => ({
  name: person.name.trim() ? '' : 'Enter a name.',
  email: /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(person.email) ? '' : 'Enter an email address.',
})

export default function PeopleRecords({ list, save, remove }: Props) {
  const [rows, setRows] = useState<Person[] | null>(null)
  const [record, setRecord] = useState<Person>()
  const [draft, setDraft] = useState<Person>()
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  /** The same as `busy`, readable by a second press that comes before the redraw. */
  const running = useRef(false)
  const [tried, setTried] = useState(false)
  const [problem, setProblem] = useState('')
  const [done, setDone] = useState('')
  const section = useRef<HTMLElement>(null)
  const body = useRef<HTMLDivElement>(null)
  /** Where the row of the record was: the focus goes there when the row is gone. */
  const place = useRef(0)
  const editing = !!draft
  const wasEditing = useRef(false)

  useEffect(() => {
    void list().then(setRows)
  }, [list])

  // After the form or the view is drawn.
  useEffect(() => {
    if (editing !== wasEditing.current && open) body.current?.querySelector<HTMLElement>(editing ? 'input' : '[data-edit]')?.focus()
    wasEditing.current = editing
  }, [editing])

  const dirty = !!draft && JSON.stringify(draft) !== JSON.stringify(record)
  const errors = draft && tried ? check(draft) : { name: '', email: '' }

  function show(person: Person) {
    place.current = rows!.findIndex((row) => row.id === person.id)
    wasEditing.current = false
    setRecord(person)
    setDraft(undefined)
    setProblem('')
    setDone('')
    setOpen(true)
  }

  /** The close button, Escape and the dark area. Typed changes are not dropped. */
  function close() {
    if (running.current) return
    if (dirty) return setProblem('Save or cancel your changes first.')
    setOpen(false)
  }

  function view() {
    setDraft(undefined)
    setProblem('')
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (running.current) return
    setTried(true)
    const wrong = (['name', 'email'] as const).find((key) => check(draft!)[key])
    if (wrong) return document.getElementById(`record-${wrong}`)?.focus()
    const person = draft!
    running.current = true
    setBusy(true)
    setProblem('')
    try {
      await save(person)
    } catch {
      setProblem('Saving failed. Your changes are still here.')
      return
    } finally {
      running.current = false
      setBusy(false)
    }
    setRows((last) => last!.map((row) => (row.id === person.id ? person : row)))
    setRecord(person)
    view()
  }

  async function destroy() {
    const person = record!
    running.current = true
    setProblem('')
    try {
      await remove(person.id)
    } catch (error) {
      setProblem(`${person.name} was not deleted.`)
      // Rejecting keeps the question open with OK usable again.
      throw error
    } finally {
      running.current = false
    }
    setRows((last) => last!.filter((row) => row.id !== person.id))
    setDone(`${person.name} was deleted.`)
    setOpen(false)
  }

  // The dialog gives the focus back by itself. Only a row that is gone needs another place.
  function focusAfterClose() {
    if (rows?.some((row) => row.id === record?.id)) return
    const buttons = section.current?.querySelectorAll<HTMLElement>('[data-open]') ?? []
    ;(buttons[Math.min(place.current, buttons.length - 1)] ?? section.current?.querySelector('h1'))?.focus()
  }

  const columns: ITableColumn<Person>[] = [
    { title: 'Name', dataIndex: 'name' },
    {
      title: 'Details',
      key: 'open',
      render: (_, person) => (
        <IButton data-open aria-label={`Open ${person.name}`} onClick={() => show(person)}>
          Open
        </IButton>
      ),
    },
  ]

  return (
    <section ref={section} className="flex flex-col gap-3">
      <h1 tabIndex={-1} className="text-lg font-semibold">
        People
      </h1>
      <p role="status" className="text-sm text-ink-muted">
        {done}
      </p>
      <ITable columns={columns} dataSource={rows ?? []} rowKey="id" loading={rows === null} pagination={false} />

      <IModal
        open={open}
        title={draft ? 'Edit person' : (record?.name ?? '')}
        footer={null}
        onClose={close}
        onAfterOpenChange={(shown) => !shown && focusAfterClose()}
      >
        {open && record && (
          <div ref={body} className="flex flex-col gap-4">
            {problem && <IAlert variant="danger">{problem}</IAlert>}
            {draft ? (
              <form noValidate onSubmit={(event) => void submit(event)}>
                <IFormItem label="Name" htmlFor="record-name" required error={errors.name}>
                  <IInput id="record-name" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
                </IFormItem>
                <IFormItem label="Email" htmlFor="record-email" required error={errors.email}>
                  <IInput id="record-email" type="email" value={draft.email} onChange={(e) => setDraft({ ...draft, email: e.target.value })} />
                </IFormItem>
                <div className="flex justify-end gap-2">
                  <IButton onClick={view}>Cancel</IButton>
                  <IButton type="submit" variant="primary" loading={busy}>
                    Save
                  </IButton>
                </div>
              </form>
            ) : (
              <>
                <dl>
                  <dt className="text-sm text-ink-muted">Email</dt>
                  <dd className="wrap-break-word">{record.email}</dd>
                </dl>
                <div className="flex flex-wrap justify-end gap-2">
                  <IPopconfirm title={`Delete ${record.name}?`} description="This cannot be undone." okText="Delete" danger onConfirm={destroy}>
                    <IButton danger>Delete</IButton>
                  </IPopconfirm>
                  <IButton
                    data-edit
                    variant="primary"
                    onClick={() => {
                      setTried(false)
                      setProblem('')
                      setDraft({ ...record })
                    }}
                  >
                    Edit
                  </IButton>
                </div>
              </>
            )}
          </div>
        )}
      </IModal>
    </section>
  )
}
