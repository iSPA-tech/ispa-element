// Search and filters whose applied values live in the address: reload, share and Back give the same list.
import { IAlert, IButton, IEmpty, IInput, ISelect, ISpin } from '@ispa-tech/element-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'

type Person = { id: number; name: string; status: string }
type Query = { q: string; status: string }
type Props = { search: (query: Query, signal: AbortSignal) => Promise<Person[]> }

const statuses = [
  { value: '', label: 'Any status' },
  { value: 'active', label: 'Active' },
  { value: 'invited', label: 'Invited' },
  { value: 'blocked', label: 'Blocked' },
]

/** The address is user input: an unknown status is ignored. */
function read(): Query {
  const params = new URLSearchParams(location.search)
  const status = params.get('status') ?? ''
  return { q: params.get('q') ?? '', status: statuses.some((s) => s.value === status) ? status : '' }
}

function write(query: Query) {
  // Other parameters of the page stay.
  const params = new URLSearchParams(location.search)
  for (const key of ['q', 'status'] as const) {
    if (query[key]) params.set(key, query[key])
    else params.delete(key)
  }
  const next = `${location.pathname}${params.size ? `?${params}` : ''}`
  if (next !== `${location.pathname}${location.search}`) history.pushState(null, '', next)
}

export default function FilteredList({ search }: Props) {
  /** What the fields show. It is applied with Enter or Search, not at each key. */
  const [form, setForm] = useState<Query>(read)
  const [rows, setRows] = useState<Person[]>([])
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const request = useRef(0)
  const controller = useRef<AbortController>(undefined)

  async function load() {
    const mine = ++request.current
    controller.current?.abort()
    controller.current = new AbortController()
    setLoading(true)
    setFailed(false)
    try {
      const found = await search(read(), controller.current.signal)
      if (mine === request.current) setRows(found)
    } catch {
      if (mine === request.current) setFailed(true)
    } finally {
      if (mine === request.current) setLoading(false)
    }
  }

  useEffect(() => {
    /** First load, Back and Forward: the address is the truth. */
    const restore = () => {
      setForm(read())
      void load()
    }
    window.addEventListener('popstate', restore)
    restore()
    return () => {
      window.removeEventListener('popstate', restore)
      controller.current?.abort()
    }
  }, [search])

  function apply(query: Query) {
    setForm(query)
    write({ q: query.q.trim(), status: query.status })
    void load()
  }
  function submit(event: FormEvent) {
    event.preventDefault()
    apply(form)
  }

  return (
    <section className="flex flex-col gap-3">
      <form role="search" className="flex flex-col gap-2 sm:flex-row sm:items-end" onSubmit={submit}>
        <label className="flex flex-1 flex-col gap-1 text-sm">
          Name
          <IInput value={form.q} onChange={(e) => setForm({ ...form, q: e.target.value })} />
        </label>
        <label className="flex flex-col gap-1 text-sm sm:w-44">
          Status
          <ISelect value={form.status} options={statuses} onChange={(status) => setForm({ ...form, status: status ?? '' })} />
        </label>
        <div className="flex gap-2">
          <IButton type="submit" variant="primary">
            Search
          </IButton>
          <IButton onClick={() => apply({ q: '', status: '' })}>Clear</IButton>
        </div>
      </form>
      <p role="status" className="text-sm text-ink-muted">
        {loading ? 'Loading' : `${rows.length} found`}
      </p>
      {failed && (
        <IAlert variant="danger" action={<IButton onClick={() => void load()}>Retry</IButton>}>
          The search failed.
        </IAlert>
      )}
      <ISpin spinning={loading}>
        {!rows.length && !loading && !failed ? (
          <IEmpty description="Nothing matches these filters." />
        ) : (
          <ul className="divide-y divide-border">
            {rows.map((person) => (
              <li key={person.id} className="flex justify-between gap-2 py-2">
                <span className="min-w-0 wrap-break-word">{person.name}</span>
                <span className="text-ink-muted">{person.status}</span>
              </li>
            ))}
          </ul>
        )}
      </ISpin>
    </section>
  )
}
