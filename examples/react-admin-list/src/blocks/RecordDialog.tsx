// The edit dialog pattern without any field: load, save once, retry, validation, field errors, ask before changes are lost.
import { IAlert, IButton, IModal, ISpin } from '@ispa-tech/element-react'
import { useEffect, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { ClearIcon, RetryIcon, SaveIcon, TrashIcon } from '../icons'

type Errors = Record<string, string | undefined>

export type RecordDialogProps<T extends object> = {
  open: boolean
  /** The record to load, or `null` to start a new one from `blank`. */
  recordId: string | number | null
  title: string
  width?: number
  /** Prefixes the control ids: the control of the field `email` has the id `<name>_email`. */
  name?: string
  text: {
    loading: string
    loadFailed: string
    cancel: string
    retry: string
    save: string
    saveFailed: string
    discardTitle: string
    discardBody: string
    keep: string
    discard: string
  }
  blank: () => T
  load: (id: string | number, signal: AbortSignal) => Promise<T>
  save: (draft: T) => Promise<unknown>
  /** Checks the draft: a message for each field that is wrong. */
  validate?: (draft: T) => Errors
  /** What a rejected save says: errors for fields, or a message in place of `text.saveFailed`. */
  readError?: (error: unknown) => { fields?: Errors; message?: string } | undefined
  onClose: () => void
  onSaved: (result: any) => void
  /** Runs once the dialog has left the screen. Use it to put the focus back. */
  onAfterClose?: () => void
}

/** What the fields of the dialog get. */
export type RecordFields<T> = {
  draft: T
  set: <K extends keyof T>(key: K, value: T[K]) => void
  saving: boolean
  /** Messages of `validate`, for the fields the person has left or tried to save. */
  invalid: Errors
  /** What the last save said about a field. It goes away when the value changes. */
  errors: Errors
  /** Call it when the person leaves a field: its message may show from then on. */
  blur: (key: keyof T & string) => void
}

export function RecordDialog<T extends object>(props: RecordDialogProps<T> & { children: (fields: RecordFields<T>) => ReactNode }) {
  const { open, recordId, title, width, name = 'record', text, blank, onClose, onAfterClose, children } = props

  const [draft, setDraft] = useState<T>(blank)
  const original = useRef('')
  const [state, setState] = useState<'loading' | 'failed' | 'ready'>('loading')
  const [saving, setSaving] = useState(false)
  /** The same as `saving`, readable by a second press that comes before the redraw. */
  const busy = useRef(false)
  const [saveMessage, setSaveMessage] = useState<string | null>(null)
  /** Field errors of the last save, with the values they were given for. */
  const [rejected, setRejected] = useState<Record<string, { value: unknown; error: string | undefined }>>({})
  const [touched, setTouched] = useState<ReadonlySet<string>>(new Set())
  const [asking, setAsking] = useState(false)
  const fields = useRef<HTMLDivElement>(null)

  const latest = useRef(0)
  const controller = useRef<AbortController>(undefined)

  async function start() {
    const request = ++latest.current
    controller.current?.abort()
    controller.current = new AbortController()
    setState('loading')
    setSaveMessage(null)
    setAsking(false)
    setRejected({})
    setTouched(new Set())
    try {
      const record = recordId === null ? blank() : await props.load(recordId, controller.current.signal)
      if (request !== latest.current) return
      setDraft({ ...record })
      original.current = JSON.stringify({ ...record })
      setState('ready')
    } catch {
      if (request === latest.current) setState('failed')
    }
  }
  // A layout effect, so a dialog opened again is never painted with the record of the last time.
  useLayoutEffect(() => {
    if (open) void start()
    return () => {
      latest.current++
      controller.current?.abort()
    }
  }, [open, recordId])

  // The dialog opens before the fields exist, so the focus is moved by hand: when they appear, and when the dialog does.
  const focusFirst = () => fields.current?.querySelector<HTMLElement>('input:not([disabled]), textarea:not([disabled]), [role="combobox"]')?.focus()
  useEffect(() => {
    if (open && state === 'ready') focusFirst()
  }, [open, state])

  const problems = props.validate?.(draft) ?? {}
  const invalid: Errors = {}
  for (const key of touched) invalid[key] = problems[key]
  const errors: Errors = {}
  for (const [key, old] of Object.entries(rejected)) errors[key] = old.error

  function set<K extends keyof T>(key: K, value: T[K]) {
    setDraft((last) => ({ ...last, [key]: value }))
    setRejected((last) => {
      const old = last[key as string]
      if (!old || old.value === value) return last
      const { [key as string]: _, ...rest } = last
      return rest
    })
  }
  const blur = (key: string) => setTouched((last) => new Set(last).add(key))

  const dirty = state === 'ready' && JSON.stringify(draft) !== original.current

  function requestClose() {
    // While a save runs the answer is still on its way, so the dialog stays.
    if (busy.current) return
    if (dirty) setAsking(true)
    else onClose()
  }
  function discard() {
    setAsking(false)
    onClose()
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (busy.current) return
    const wrong = Object.keys(problems).filter((key) => problems[key])
    if (wrong.length) {
      setTouched(new Set(wrong))
      document.getElementById(`${name}_${wrong[0]}`)?.focus()
      return
    }
    busy.current = true
    setSaving(true)
    setSaveMessage(null)
    setRejected({})
    const sent = { ...draft }
    try {
      props.onSaved(await props.save(sent))
    } catch (error) {
      const read = props.readError?.(error)
      if (read?.fields) {
        const values = sent as Record<string, unknown>
        setRejected(Object.fromEntries(Object.entries(read.fields).map(([key, message]) => [key, { value: values[key], error: message }])))
      } else setSaveMessage(read?.message ?? text.saveFailed)
    } finally {
      busy.current = false
      setSaving(false)
    }
  }

  return (
    <>
      {/* Before the edit dialog, so that "Discard" closes this one first and the focus can leave the other. */}
      <IModal open={open && asking} title={text.discardTitle} width={420} footer={null} onClose={() => setAsking(false)}>
        <p>{text.discardBody}</p>
        <div className="mt-4 flex flex-wrap justify-end gap-2">
          <IButton data-test="keep" onClick={() => setAsking(false)}>
            {text.keep}
          </IButton>
          <IButton danger icon={TrashIcon} data-test="discard" onClick={discard}>
            {text.discard}
          </IButton>
        </div>
      </IModal>

      <IModal
        open={open}
        title={title}
        width={width}
        footer={null}
        onClose={requestClose}
        onAfterOpenChange={(shown) => (shown ? focusFirst() : onAfterClose?.())}
      >
        {!open ? null : state === 'loading' ? (
          <div className="py-8 text-center">
            <ISpin tip={text.loading} />
          </div>
        ) : state === 'failed' ? (
          <>
            <IAlert variant="danger">{text.loadFailed}</IAlert>
            <div className="mt-4 flex flex-wrap justify-end gap-2">
              <IButton icon={ClearIcon} onClick={requestClose}>
                {text.cancel}
              </IButton>
              <IButton variant="primary" icon={RetryIcon} data-test="load-retry" onClick={() => void start()}>
                {text.retry}
              </IButton>
            </div>
          </>
        ) : (
          <form noValidate onSubmit={submit}>
            {saveMessage !== null && (
              <IAlert
                variant="danger"
                className="mb-4"
                action={
                  <IButton type="submit" icon={RetryIcon} loading={saving} data-test="save-retry">
                    {text.retry}
                  </IButton>
                }
              >
                {saveMessage}
              </IAlert>
            )}
            <div ref={fields}>{children({ draft, set, saving, invalid, errors, blur })}</div>
            <div className="flex flex-wrap justify-end gap-2">
              <IButton icon={ClearIcon} data-test="cancel" onClick={requestClose}>
                {text.cancel}
              </IButton>
              <IButton type="submit" variant="primary" icon={SaveIcon} loading={saving} data-test="save">
                {text.save}
              </IButton>
            </div>
          </form>
        )}
      </IModal>
    </>
  )
}
