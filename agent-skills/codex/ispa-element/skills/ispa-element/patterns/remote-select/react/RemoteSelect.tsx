// A select whose options come from the server as the person types. Needs `optionsFor` and `onSearch` of the select: 2026.12.25.
import { IFormItem, ISelect } from '@ispa-tech/element-react'
import { useEffect, useRef, useState } from 'react'

type Option = { value: number; label: string }
type Props = { search: (term: string, signal: AbortSignal) => Promise<Option[]> }

export default function RemoteSelect({ search }: Props) {
  const [term, setTerm] = useState('')
  /** The rows with the text they answer. The select never takes a row of another text by Enter. */
  const [answer, setAnswer] = useState<{ query: string; rows: Option[] }>({ query: '', rows: [] })
  /** Kept with its label: the next search may not contain the chosen option. */
  const [chosen, setChosen] = useState<Option>()
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const request = useRef(0)

  useEffect(() => {
    const mine = ++request.current
    const controller = new AbortController()
    setLoading(true)
    const settle = (rows: Option[], wrong: boolean) => {
      if (mine !== request.current) return
      setAnswer({ query: term, rows })
      setFailed(wrong)
      setLoading(false)
    }
    const timer = setTimeout(
      () => {
        search(term.trim(), controller.signal).then(
          (rows) => settle(rows, false),
          () => settle([], true),
        )
      },
      term ? 250 : 0,
    )
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [search, term])

  const { query, rows } = answer
  const options = chosen && !rows.some((o) => o.value === chosen.value) ? [...rows, chosen] : rows

  return (
    <div className="flex flex-col gap-1">
      <IFormItem label="Person" htmlFor="person-choice" error={failed ? 'The search failed. Type again to retry.' : ''}>
        <ISelect<number>
          id="person-choice"
          value={chosen?.value ?? null}
          options={options}
          optionsFor={query}
          showSearch
          filterOption={false}
          loading={loading}
          allowClear
          placeholder="Type a name"
          emptyText={loading ? 'Searching' : 'Nobody found'}
          onSearch={setTerm}
          onChange={(value) => setChosen(options.find((o) => o.value === value))}
        />
      </IFormItem>
      <p role="status" className="text-sm text-ink-muted">
        {chosen ? `Chosen: ${chosen.label}` : 'Nobody chosen'}
      </p>
    </div>
  )
}
