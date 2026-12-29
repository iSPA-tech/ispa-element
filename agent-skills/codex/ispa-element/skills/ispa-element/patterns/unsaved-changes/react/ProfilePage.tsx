// A page with a form that asks before its changes are lost. It does not depend on a router: see the notes of the pattern.
import { IAlert, IButton, IInput, IModal, ITextarea } from '@ispa-tech/element-react'
import { useEffect, useImperativeHandle, useRef, useState, type FormEvent, type Ref } from 'react'

type Values = { name: string; about: string }
type Props = {
  initial: Values
  save: (values: Values) => Promise<unknown>
  leave: () => void
  /** For navigation that is outside this page, such as a menu of the shell. */
  ref?: Ref<{ confirmLeave: () => Promise<boolean> }>
}

export default function ProfilePage({ initial, save, leave, ref }: Props) {
  const [values, setValues] = useState(initial)
  const [savedAs, setSavedAs] = useState(() => JSON.stringify(initial))
  const dirty = JSON.stringify(values) !== savedAs
  const [saving, setSaving] = useState(false)
  const busy = useRef(false)
  const [state, setState] = useState<'' | 'saved' | 'failed'>('')
  const [asking, setAsking] = useState(false)
  const answer = useRef<(leave: boolean) => void>(undefined)

  /** True when the page may be left: at once when nothing changed, else after the person said so. */
  function confirmLeave(): Promise<boolean> {
    if (!dirty) return Promise.resolve(true)
    answer.current?.(false)
    setAsking(true)
    return new Promise((resolve) => (answer.current = resolve))
  }
  function decide(yes: boolean) {
    setAsking(false)
    answer.current?.(yes)
    answer.current = undefined
  }
  useImperativeHandle(ref, () => ({ confirmLeave }))

  useEffect(() => {
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])
  useEffect(() => () => answer.current?.(false), [])

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (busy.current) return
    busy.current = true
    setSaving(true)
    setState('')
    try {
      await save(values)
      // What was typed while the save ran stays unsaved.
      setSavedAs(JSON.stringify(values))
      setState('saved')
    } catch {
      setState('failed')
    } finally {
      busy.current = false
      setSaving(false)
    }
  }

  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-lg font-semibold">Profile</h1>
        <IButton
          onClick={() =>
            void confirmLeave().then((yes) => {
              if (yes) leave()
            })
          }
        >
          Back to list
        </IButton>
      </div>
      <form className="flex flex-col gap-3" onSubmit={(event) => void submit(event)}>
        {state === 'failed' && <IAlert variant="danger">Saving failed. Your changes are still here.</IAlert>}
        <label className="flex flex-col gap-1 text-sm">
          Name
          <IInput value={values.name} onChange={(e) => setValues({ ...values, name: e.target.value })} />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          About
          <ITextarea rows={3} value={values.about} onChange={(e) => setValues({ ...values, about: e.target.value })} />
        </label>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p role="status" className="text-sm text-ink-muted">
            {dirty ? 'Unsaved changes' : state === 'saved' ? 'Saved.' : 'No changes'}
          </p>
          <IButton type="submit" variant="primary" loading={saving}>
            Save
          </IButton>
        </div>
      </form>

      <IModal open={asking} title="Leave without saving?" width={420} footer={null} onClose={() => decide(false)}>
        <p>What you typed has not been saved.</p>
        <div className="mt-4 flex justify-end gap-2">
          <IButton onClick={() => decide(false)}>Keep editing</IButton>
          <IButton danger onClick={() => decide(true)}>
            Leave
          </IButton>
        </div>
      </IModal>
    </section>
  )
}
