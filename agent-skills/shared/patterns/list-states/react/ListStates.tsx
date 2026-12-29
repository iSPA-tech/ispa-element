// The four states of a list: first load, empty, error and ready. A failed reload keeps the rows that were there.
import { IAlert, IButton, IEmpty, ISkeleton } from '@ispa-tech/element-react'
import { useEffect, useState } from 'react'

type Person = { id: number; name: string }
type Props = { load: (signal: AbortSignal) => Promise<Person[]> }

export default function ListStates({ load }: Props) {
  /** `null` until the first answer: "not loaded" and "empty" are different. */
  const [rows, setRows] = useState<Person[] | null>(null)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const reload = () => setAttempt((n) => n + 1)

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    load(controller.signal).then(
      (answer) => {
        // The effect was replaced: this answer is old.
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

  return (
    <section className="flex flex-col gap-3" aria-busy={loading}>
      <div className="flex justify-end">
        <IButton loading={loading} onClick={reload}>
          Reload
        </IButton>
      </div>
      {failed && (
        <IAlert variant="danger" action={<IButton onClick={reload}>Retry</IButton>}>
          {rows ? 'Reloading failed. These rows may be old.' : 'The list did not load.'}
        </IAlert>
      )}
      {rows === null && loading ? (
        <div role="status" aria-label="Loading">
          <ISkeleton lines={4} />
        </div>
      ) : rows && !rows.length ? (
        <IEmpty description="No people yet." />
      ) : (
        <ul className="divide-y divide-border">
          {rows?.map((person) => (
            <li key={person.id} className="py-2 wrap-break-word">
              {person.name}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
