// Recent activity with a date filter, and how much happened on each day, as bars or as a table of the same numbers.
import { IAlert, IButton, IEmpty, IRangePicker, ISpin } from '@ispa-tech/element-react'
import { useEffect, useMemo, useState } from 'react'

type Entry = { id: number; at: string; who: string; action: string }
type Range = { from: string | null; to: string | null }
type Props = { load: (range: Range, signal: AbortSignal) => Promise<Entry[]> }
type Dated = Entry & { when: Date }

/** The newest days the overview draws. */
const DAYS = 14
/** The local calendar day. `toISOString()` would give the day in UTC, which is another day near midnight. */
const day = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
const time = (date: Date) => `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`


/** Every day from the first to the last entry, the quiet ones too: a gap left out would look like none. */
function daily(newest: Dated[]) {
  if (!newest.length) return []
  const counts = new Map<string, number>()
  for (const entry of newest) counts.set(day(entry.when), (counts.get(day(entry.when)) ?? 0) + 1)
  const first = day(newest.at(-1)!.when)
  const days: { day: string; count: number }[] = []
  for (const date = new Date(newest[0]!.when); days.length < DAYS && day(date) >= first; date.setDate(date.getDate() - 1))
    days.push({ day: day(date), count: counts.get(day(date)) ?? 0 })
  return days.reverse()
}

export default function ActivityOverview({ load }: Props) {
  const [value, setValue] = useState<[Date, Date] | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [entries, setEntries] = useState<Entry[]>([])
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [table, setTable] = useState(false)

  const newest = useMemo(() => entries.map((entry) => ({ ...entry, when: new Date(entry.at) })).sort((a, b) => +b.when - +a.when), [entries])
  const perDay = useMemo(() => daily(newest), [newest])
  const most = Math.max(1, ...perDay.map((d) => d.count))

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setFailed(false)
    load({ from: value ? day(value[0]) : null, to: value ? day(value[1]) : null }, controller.signal).then(
      (answer) => {
        if (controller.signal.aborted) return
        setEntries(answer)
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
      <div role="group" aria-label="Days" className="flex flex-col gap-1 text-sm">
        <span aria-hidden="true">Days</span>
        <IRangePicker value={value} format="YYYY-MM-DD" placeholder={['First day', 'Last day']} className="w-full max-w-sm" onChange={setValue} />
      </div>
      <p role="status" className="text-sm text-ink-muted">
        {loading ? 'Loading' : `${entries.length} entries`}
      </p>
      {failed && (
        <IAlert variant="danger" action={<IButton onClick={() => setAttempt(attempt + 1)}>Retry</IButton>}>
          The activity did not load.
        </IAlert>
      )}
      <ISpin spinning={loading}>
        {!entries.length && !loading && !failed ? (
          <IEmpty description="Nothing happened in these days." />
        ) : entries.length ? (
          <div className="flex flex-col gap-4">
            <figure className="flex flex-col gap-2">
              <figcaption className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold">Entries per day</span>
                <IButton variant="link" className="dark:hover:text-primary-ink" aria-pressed={table} onClick={() => setTable(!table)}>
                  Show as table
                </IButton>
              </figcaption>
              {table ? (
                <table className="w-full max-w-xs text-sm">
                  <thead>
                    <tr className="border-b border-border">
                      <th scope="col" className="py-1 text-start font-semibold">
                        Day
                      </th>
                      <th scope="col" className="py-1 text-end font-semibold">
                        Entries
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {perDay.map((d) => (
                      <tr key={d.day} className="border-b border-border">
                        <th scope="row" className="py-1 text-start font-normal">
                          {d.day}
                        </th>
                        <td className="py-1 text-end tabular-nums">{d.count}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <ul className="flex flex-col gap-1">
                  {perDay.map((d) => (
                    <li key={d.day} className="flex items-center gap-2 text-sm">
                      <time dateTime={d.day} className="w-24 shrink-0 tabular-nums text-ink-muted">
                        {d.day}
                      </time>
                      <svg aria-hidden="true" className="h-2 min-w-0 flex-1 fill-primary forced-colors:fill-[CanvasText]">
                        <rect width={`${(d.count / most) * 100}%`} height="100%" rx="2" />
                      </svg>
                      <span className="w-6 shrink-0 text-end tabular-nums">{d.count}</span>
                    </li>
                  ))}
                </ul>
              )}
            </figure>
            <ol aria-label="Recent activity" className="divide-y divide-border border-t border-border">
              {newest.map((entry) => (
                <li key={entry.id} className="flex flex-col gap-x-3 py-2 text-sm sm:flex-row sm:justify-between">
                  <span className="min-w-0 wrap-break-word">
                    <span className="font-semibold">{entry.who}</span> {entry.action}
                  </span>
                  <time dateTime={entry.at} className="shrink-0 tabular-nums text-ink-muted">
                    {day(entry.when)} {time(entry.when)}
                  </time>
                </li>
              ))}
            </ol>
          </div>
        ) : null}
      </ISpin>
    </section>
  )
}
