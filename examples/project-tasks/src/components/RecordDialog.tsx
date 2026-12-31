import { IAlert, IButton, IModal, IResult, ISkeleton, useIspaForm, type IspaForm } from '@ispa-tech/element-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { FieldError, StaleError } from '../data/api'
import type { Refusals } from '../domain/rules'
import { clearMessage } from '../notify'
import { useUnsaved } from '../use-unsaved'

export interface Loaded<Input, Extra> {
  input: Input
  /** Of the stored record; a new one has none. */
  revision?: number
  /** What the fields need besides, such as the choices of a select. */
  extra: Extra
}
interface Props<Input extends object, Extra, Saved> {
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
  children: (form: IspaForm<Input>, extra: Extra) => ReactNode
}

/**
 * Add or edit one record in a dialog: loads it, saves it, and asks before typed values are thrown away. The form checks it,
 * sends it once, and shows what the server refuses at its field.
 */
export function RecordDialog<Input extends object, Extra, Saved>({ title, noun, load, check, save, onSaved, onClose, children }: Props<Input, Extra, Saved>) {
  const [state, setState] = useState<'loading' | 'failed' | 'missing' | 'ready'>('loading')
  const [loaded, setLoaded] = useState<Loaded<Input, Extra>>()
  const [saveError, setSaveError] = useState<{ text: string; stale: boolean }>()
  const sending = useRef(false)
  const saved = useRef(false)

  const form = useIspaForm<Input>({
    initial: {} as Input,
    check,
    async onSubmit(values, { setErrors }) {
      clearMessage()
      setSaveError(undefined)
      sending.current = true
      try {
        const record = await save(values, loaded?.revision)
        saved.current = true
        sending.current = false
        onSaved(record)
      } catch (error) {
        sending.current = false
        if (error instanceof FieldError) setErrors(error.fields)
        else setSaveError({ text: (error as Error).message, stale: error instanceof StaleError })
      }
    },
    onFailed: () => setSaveError(undefined),
  })

  const dirty = state === 'ready' && JSON.stringify(form.values) !== JSON.stringify(loaded?.input)
  const { mayLeave } = useUnsaved({ dirty: () => dirty && !saved.current, busy: () => sending.current, close: onClose })
  async function close() {
    if (!sending.current && (await mayLeave())) onClose()
  }

  const request = useRef(0)
  async function start() {
    const own = ++request.current
    setState('loading')
    setSaveError(undefined)
    try {
      const record = await load()
      if (own !== request.current) return
      if (!record) return setState('missing')
      setLoaded(record)
      form.reset(record.input)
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
    if (state === 'ready') form.props.ref.current?.querySelector<HTMLElement>('input:enabled, textarea')?.focus()
  }, [state])

  // What was sent stays on screen until the answer is there: typing meanwhile would be lost.
  const control: typeof form.control = (name) => {
    const own = form.control(name)
    return { ...own, onChange: (next) => !sending.current && own.onChange(next) }
  }

  return (
    <IModal open title={title} width={640} footer={null} closable={!form.pending} onClose={() => void close()}>
      {state === 'loading' ? (
        <ISkeleton lines={6} />
      ) : state !== 'ready' || !loaded ? (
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
        <form {...form.props} name={noun}>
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
            {children({ ...form, control }, loaded.extra)}
          </div>
          <div className="flex flex-wrap justify-end gap-2">
            <IButton disabled={form.pending} onClick={() => void close()}>
              Cancel
            </IButton>
            <IButton type="submit" variant="primary" loading={form.pending}>
              Save {noun}
            </IButton>
          </div>
        </form>
      )}
    </IModal>
  )
}
