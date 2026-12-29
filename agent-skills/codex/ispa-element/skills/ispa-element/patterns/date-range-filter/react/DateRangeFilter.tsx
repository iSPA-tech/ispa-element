// Filter by a range of days. The request gets calendar days as `YYYY-MM-DD` text, never a moment in time.
import { IAlert, IButton, IEmpty, IRangePicker, ISpin } from '@ispa-tech/element-react'
import { useEffect, useState } from 'react'

type Person = { id: number; name: string; joined: string }
type Range = { from: string | null; to: string | null }
type Props = { load: (range: Range, signal: AbortSignal) => Promise<Person[]> }

/** The local calendar day. `toISOString()` would give the day in UTC, which is another day near midnight. */
const day = (date: Date | null | undefined) =>
  date ? `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}` : null

export default function DateRangeFilter({ load }: Props) {
  const [value, setValue] = useState<[Date, Date] | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [rows, setRows] = useState<Person[]>([])
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setFailed(false)
    load({ from: day(value?.[0]), to: day(value?.[1]) }, controller.signal).then(
      (answer) => {
        if (controller.signal.aborted) return
        setRows(answer)
        setLoading(false)
      },
      () => {
        if (controller.signal.aborted) return
        setFailed(true)
        setLoading(false)
      },
    )
    return () => controller.abort()
  }, [load, value, attempt])

  return (
    <section className="flex flex-col gap-3">
      <div role="group" aria-label="Joined between" className="flex flex-col gap-1 text-sm">
        <span aria-hidden="true">Joined between</span>
        <IRangePicker value={value} format="YYYY-MM-DD" placeholder={['First day', 'Last day']} className="w-full max-w-sm" onChange={setValue} />
      </div>
      <p role="status" className="text-sm text-ink-muted">
        {loading ? 'Loading' : `${rows.length} found`}
      </p>
      {failed && (
        <IAlert variant="danger" action={<IButton onClick={() => setAttempt(attempt + 1)}>Retry</IButton>}>
          The list did not load.
        </IAlert>
      )}
      <ISpin spinning={loading}>
        {!rows.length && !loading && !failed ? (
          <IEmpty description="Nobody joined in these days." />
        ) : (
          <ul className="divide-y divide-border">
            {rows.map((person) => (
              <li key={person.id} className="flex justify-between gap-2 py-2">
                <span className="min-w-0 wrap-break-word">{person.name}</span>
                <time dateTime={person.joined} className="shrink-0 text-ink-muted">
                  {person.joined}
                </time>
              </li>
            ))}
          </ul>
        )}
      </ISpin>
    </section>
  )
}
