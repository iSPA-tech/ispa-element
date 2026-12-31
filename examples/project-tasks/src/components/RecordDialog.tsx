import { IAlert, IButton, IModal, IResult, ISkeleton } from '@ispa-tech/element-react'
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { FieldError, StaleError } from '../data/api'
import type { Refusals } from '../domain/rules'
import { clearMessage } from '../notify'
import { useUnsaved } from '../use-unsaved'

export interface Fields<Input> {
  values: Input
  set: (change: Partial<Input>) => void
  errors: Refusals<Input>
}
export interface Loaded<Input, Extra> {
  input: Input
  /** Of the stored record; a new one has none. */
  revision?: number
  /** What the fields need besides, such as the choices of a select. */
  extra: Extra
}
interface Props<Input, Extra, Saved> {
  title: string
  /** What the record is called, such as `task`. Also the name of the form. */
  noun: string
  /** `null` when the record is gone. */
  load: () => Promise<Loaded<Input, Extra> | null>
  /** What the values say about themselves. The server checks the rest. */
  check: (input: Input) => Refusals<Input>
  save: (input: Input, revision: number | undefined) => Promise<Saved>
  onSaved: (record: Saved) => void
  onClose: () => void
  children: (fields: Fields<Input>, extra: Extra) => ReactNode
}

/**
 * Add or edit one record in a dialog: loads it, checks it, saves it once, shows what the server refuses at its field, and asks
 * before typed values are thrown away. The React package has no form component: the fields are `IFormItem`s that get their
 * `error` from here. A message comes with the first Save and goes when its value is right.
 */
export function RecordDialog<Input extends object, Extra, Saved>({ title, noun, load, check, save, onSaved, onClose, children }: Props<Input, Extra, Saved>) {
  const [state, setState] = useState<'loading' | 'failed' | 'missing' | 'ready'>('loading')
  const [loaded, setLoaded] = useState<Loaded<Input, Extra>>()
  const [values, setValues] = useState<Input>()
  const [tried, setTried] = useState(false)
  /** What the server said, with the value it was said about. */
  const [refused, setRefused] = useState<Partial<Record<keyof Input, { value: unknown; message: string }>>>({})
  const [saveError, setSaveError] = useState<{ text: string; stale: boolean }>()
  const [saving, setSaving] = useState(false)
  /** The same as `saving`, for a second press that comes before the next drawing. */
  const sending = useRef(false)
  const saved = useRef(false)
  const form = useRef<HTMLFormElement>(null)

  const dirty = state === 'ready' && JSON.stringify(values) !== JSON.stringify(loaded?.input)
  const { mayLeave } = useUnsaved({ dirty: () => dirty && !saved.current, busy: () => sending.current, close: onClose })
  async function close() {
    if (!sending.current && (await mayLeave())) onClose()
  }

  const request = useRef(0)
  async function start() {
    const own = ++request.current
    setState('loading')
    setSaveError(undefined)
    setRefused({})
    setTried(false)
    try {
      const record = await load()
      if (own !== request.current) return
      if (!record) return setState('missing')
      setLoaded(record)
      setValues(record.input)
      setState('ready')
    } catch {
      if (own === request.current) setState('failed')
    }
  }
  useEffect(() => {
    void start()
    return () => void request.current++
  }, [])
  useEffect(() => {
    if (state === 'ready') form.current?.querySelector<HTMLElement>('input:enabled, textarea')?.focus()
  }, [state])

  const own = tried && values ? check(values) : {}
  const errors: Refusals<Input> = {}
  for (const key in refused) if (refused[key] && refused[key].value === values?.[key]) errors[key] = refused[key].message
  Object.assign(errors, own)

  const toFirstError = () => form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (sending.current || !values || !loaded) return
    clearMessage()
    // Drawn before the focus moves, so that a screen reader finds the message on the field.
    flushSync(() => {
      setTried(true)
      setSaveError(undefined)
      setRefused({})
    })
    if (Object.keys(check(values)).length) return toFirstError()
    sending.current = true
    setSaving(true)
    try {
      const record = await save(values, loaded.revision)
      saved.current = true
      sending.current = false
      onSaved(record)
    } catch (error) {
      sending.current = false
      flushSync(() => {
        setSaving(false)
        if (error instanceof FieldError) {
          setRefused(Object.fromEntries(Object.entries(error.fields).map(([key, message]) => [key, { value: values[key as keyof Input], message }])) as typeof refused)
        } else setSaveError({ text: (error as Error).message, stale: error instanceof StaleError })
      })
      if (error instanceof FieldError) toFirstError()
    }
  }

  return (
    <IModal open title={title} width={640} footer={null} closable={!saving} onClose={() => void close()}>
      {state === 'loading' ? (
        <ISkeleton lines={6} />
      ) : state !== 'ready' || !values || !loaded ? (
        <IResult
          status="error"
          title={state === 'missing' ? `This ${noun} no longer exists` : `The ${noun} did not load`}
          extra={
            <>
              <IButton onClick={onClose}>Close</IButton>
              {state === 'failed' && (
                <IButton variant="primary" onClick={() => void start()}>
                  Retry
                </IButton>
              )}
            </>
          }
        />
      ) : (
        <form ref={form} noValidate name={noun} onSubmit={submit}>
          {saveError && (
            <IAlert
              variant="danger"
              className="mb-4"
              action={
                saveError.stale && (
                  <IButton size="sm" onClick={() => void start()}>
                    Load the new version
                  </IButton>
                )
              }
            >
              {saveError.text}
              {saveError.stale && ' Loading it replaces what you typed.'}
            </IAlert>
          )}
          <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
            {/* What was sent stays on screen until the answer is there: typing meanwhile would be lost. */}
            {children({ values, errors, set: (change) => !sending.current && setValues((last) => ({ ...last!, ...change })) }, loaded.extra)}
          </div>
          <div className="flex flex-wrap justify-end gap-2">
            <IButton disabled={saving} onClick={() => void close()}>
              Cancel
            </IButton>
            <IButton type="submit" variant="primary" loading={saving}>
              Save {noun}
            </IButton>
          </div>
        </form>
      )}
    </IModal>
  )
}
