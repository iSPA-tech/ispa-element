// A failed load or send that can be repeated. One send per row at a time, and a repeat carries the same key, so that the server
// can tell a second attempt from a second order.
import { IAlert, IButton, IEmpty, ISkeleton, ITag } from '@ispa-tech/element-react'
import { useEffect, useRef, useState } from 'react'

type Row = { id: string; label: string; detail?: string }
type State = { status: 'sending' | 'failed' | 'sent'; reason?: string }
type Props = {
  load: (signal: AbortSignal) => Promise<Row[]>
  /** Rejects with `{ message }` to say why. `key` stays the same for every attempt on this row. */
  send: (id: string, key: string) => Promise<unknown>
}

export default function SendQueue({ load, send }: Props) {
  const [rows, setRows] = useState<Row[] | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [states, setStates] = useState<Record<string, State>>({})
  /** Read before the state has been drawn: two presses in one frame still send once. */
  const busy = useRef(new Set<string>())
  /** Kept until the row is sent. */
  const keys = useRef(new Map<string, string>())
  const focusSent = useRef('')

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    load(controller.signal).then(
      (answer) => {
        if (controller.signal.aborted) return
        setRows(answer)
        setFailed(false)
        setLoading(false)
      },
      () => {
        if (controller.signal.aborted) return
        setFailed(true)
        setLoading(false)
      },
    )
    return () => controller.abort()
  }, [load, attempt])

  async function deliver(row: Row) {
    if (busy.current.has(row.id) || states[row.id]?.status === 'sent') return
    busy.current.add(row.id)
    const key = keys.current.get(row.id) ?? crypto.randomUUID()
    keys.current.set(row.id, key)
    const set = (state: State) => setStates((all) => ({ ...all, [row.id]: state }))
    set({ status: 'sending' })
    try {
      await send(row.id, key)
      keys.current.delete(row.id)
      // The button goes: keep the focus in the row if it was there.
      if (document.activeElement?.closest('[data-row]')?.getAttribute('data-row') === row.id) focusSent.current = row.id
      set({ status: 'sent' })
    } catch (failure) {
      set({ status: 'failed', reason: (failure as { message?: string })?.message || 'No answer from the server.' })
    } finally {
      busy.current.delete(row.id)
    }
  }

  const count = (status: State['status']) => Object.values(states).filter((s) => s.status === status).length

  return (
    <section className="flex flex-col gap-3" aria-busy={loading}>
      {failed && (
        <IAlert
          variant="danger"
          action={
            <IButton loading={loading} onClick={() => !loading && setAttempt(attempt + 1)}>
              Retry
            </IButton>
          }
        >
          The list did not load.
        </IAlert>
      )}
      {rows === null && loading ? (
        <div role="status" aria-label="Loading">
          <ISkeleton lines={4} />
        </div>
      ) : rows && !rows.length ? (
        <IEmpty description="Nothing to send." />
      ) : (
        rows && (
          <ul className="divide-y divide-border">
            {rows.map((row) => {
              const state = states[row.id]
              const word = state?.status === 'failed' ? 'Retry' : 'Send'
              return (
                <li key={row.id} data-row={row.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2 text-sm">
                  <span className="min-w-0 flex-1 wrap-break-word">
                    {row.label} {row.detail && <span className="text-ink-muted">{row.detail}</span>}
                  </span>
                  {state?.status === 'failed' && <ITag color="error">Not sent</ITag>}
                  {state?.status === 'sent' ? (
                    <span
                      ref={(element) => {
                        if (element && focusSent.current === row.id) {
                          focusSent.current = ''
                          element.focus()
                        }
                      }}
                      tabIndex={-1}
                      className="rounded-sm px-2 py-1"
                    >
                      Sent
                    </span>
                  ) : (
                    <IButton variant="link" className="dark:hover:text-primary-ink" loading={state?.status === 'sending'} aria-label={`${word} ${row.label}`} onClick={() => void deliver(row)}>
                      {word}
                    </IButton>
                  )}
                  {state?.status === 'failed' && <p className="w-full text-ink-muted">{state.reason}</p>}
                </li>
              )
            })}
          </ul>
        )
      )}
      <p role="status" className="sr-only">
        {count('sent')} sent, {count('failed')} not sent
      </p>
    </section>
  )
}
