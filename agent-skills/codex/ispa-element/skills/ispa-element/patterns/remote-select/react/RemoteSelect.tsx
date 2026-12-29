// Choose from options the server finds. React's ISelect reports no typing, so an input searches and the select shows the answer.
import { IFormItem, IInput, ISelect } from '@ispa-tech/element-react'
import { useEffect, useRef, useState } from 'react'

type Option = { value: number; label: string }
type Props = { search: (term: string, signal: AbortSignal) => Promise<Option[]> }

export default function RemoteSelect({ search }: Props) {
  const [term, setTerm] = useState('')
  const [found, setFound] = useState<Option[]>([])
  /** Kept with its label: the next search may not contain the chosen option. */
  const [chosen, setChosen] = useState<Option>()
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const request = useRef(0)

  useEffect(() => {
    const mine = ++request.current
    const controller = new AbortController()
    setLoading(true)
    const timer = setTimeout(
      () => {
        search(term.trim(), controller.signal).then(
          (answer) => {
            if (mine !== request.current) return
            setFound(answer)
            setFailed(false)
            setLoading(false)
          },
          () => {
            if (mine !== request.current) return
            setFound([])
            setFailed(true)
            setLoading(false)
          },
        )
      },
      term ? 250 : 0,
    )
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [search, term])

  const options = chosen && !found.some((o) => o.value === chosen.value) ? [chosen, ...found] : found

  return (
    <div className="flex flex-col gap-1">
      <IFormItem label="Search people" htmlFor="person-search">
        <IInput id="person-search" value={term} placeholder="Type a name" onChange={(e) => setTerm(e.target.value)} />
      </IFormItem>
      <IFormItem label="Person" htmlFor="person-choice" error={failed ? 'The search failed. Type again to retry.' : ''}>
        <ISelect<number>
          id="person-choice"
          value={chosen?.value ?? null}
          options={options}
          loading={loading}
          allowClear
          placeholder="Choose a person"
          emptyText={loading ? 'Searching' : 'Nobody found'}
          onChange={(value) => setChosen(options.find((o) => o.value === value))}
        />
      </IFormItem>
      <p role="status" className="text-sm text-ink-muted">
        {chosen ? `Chosen: ${chosen.label}` : 'Nobody chosen'}
      </p>
    </div>
  )
}
