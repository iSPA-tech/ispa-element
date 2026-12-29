// The history of a record: who changed what, from what, to what, grouped by day.
import { IAlert, IButton, IEmpty, ISkeleton, ITimeline, ITimelineItem } from '@ispa-tech/element-react'
import { useEffect, useRef, useState } from 'react'

type Change = { field: string; before: string; after: string }
type Entry = { id: number; at: string; who: string; action: string; changes: Change[] }
type Props = {
  load: (cursor: string | null, signal: AbortSignal) => Promise<{ entries: Entry[]; next: string | null }>
}

const day = (at: string) => new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
const time = (at: string) => new Date(at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })

export default function AuditHistory({ load }: Props) {
  const [entries, setEntries] = useState<Entry[]>([])
  const [next, setNext] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const busy = useRef(false)
  const root = useRef<HTMLElement>(null)
  const controller = useRef<AbortController>(undefined)
  /** The first of the entries that were just added, to focus once it is drawn. */
  const added = useRef<number>(undefined)

  async function fetchPage(cursor: string | null) {
    if (busy.current) return
    busy.current = true
    const { signal } = controller.current!
    setLoading(true)
    setFailed(false)
    try {
      const answer = await load(cursor, signal)
      if (signal.aborted) return
      if (cursor !== null) added.current = answer.entries[0]?.id
      setEntries((last) => (cursor === null ? answer.entries : [...last, ...answer.entries]))
      setNext(answer.next)
    } catch {
      if (signal.aborted) return
      setFailed(true)
    }
    busy.current = false
    setLoading(false)
  }

  useEffect(() => {
    controller.current = new AbortController()
    busy.current = false
    void fetchPage(null)
    return () => controller.current!.abort()
  }, [load])

  useEffect(() => {
    if (added.current === undefined) return
    root.current?.querySelector<HTMLElement>(`[data-entry="${added.current}"]`)?.focus()
    added.current = undefined
  }, [entries])

  const days = new Map<string, Entry[]>()
  for (const entry of entries) days.set(day(entry.at), [...(days.get(day(entry.at)) ?? []), entry])

  return (
    <section ref={root} className="flex flex-col gap-3">
      <h1 className="text-lg font-semibold">History</h1>
      {!entries.length && loading && (
        <div role="status" aria-label="Loading history">
          <ISkeleton lines={4} />
        </div>
      )}
      {!entries.length && !loading && !failed && <IEmpty description="Nothing has changed yet." />}
      {[...days].map(([title, list]) => (
        <div key={title} className="flex flex-col gap-2">
          <h2 className="text-sm font-semibold text-ink-muted">{title}</h2>
          <ITimeline>
            {list.map((entry) => (
              <ITimelineItem key={entry.id}>
                <div data-entry={entry.id} tabIndex={-1} className="rounded-md text-sm">
                  <p className="wrap-break-word">
                    <span className="font-medium">{entry.who}</span> {entry.action}{' '}
                    <time dateTime={entry.at} className="text-ink-muted">
                      at {time(entry.at)}
                    </time>
                  </p>
                  {entry.changes.length > 0 && (
                    <ul className="mt-1 text-ink-muted">
                      {entry.changes.map((change) => (
                        <li key={change.field} className="wrap-break-word">
                          {change.field}: from <span className="text-ink">{change.before || 'empty'}</span> to{' '}
                          <span className="text-ink">{change.after || 'empty'}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </ITimelineItem>
            ))}
          </ITimeline>
        </div>
      ))}
      {failed ? (
        <IAlert variant="danger" action={<IButton onClick={() => void fetchPage(entries.length ? next : null)}>Retry</IButton>}>
          {entries.length ? 'Older entries did not load.' : 'The history did not load.'}
        </IAlert>
      ) : (
        next !== null && (
          <IButton className="self-start" loading={loading} onClick={() => void fetchPage(next)}>
            Load more
          </IButton>
        )
      )}
      {entries.length > 0 && (
        <p role="status" className="text-sm text-ink-muted">
          {entries.length} entries shown
        </p>
      )}
    </section>
  )
}
