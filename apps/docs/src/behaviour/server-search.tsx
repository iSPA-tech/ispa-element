import '@ispa-tech/element-css/tokens.css'
import '@ispa-tech/element-css/select.css'
import { ISelect } from '@ispa-tech/element-react'
import { useState } from 'react'
import { find, kind, signal, tools } from './server-search.ts'

export default function ServerSearch() {
  const [value, setValue] = useState<string[]>([])
  const [answer, setAnswer] = useState({ query: '', options: find('') })
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(0)
  tools.answer = (query) => {
    setAnswer({ query, options: find(query) })
    setLoading(false)
  }
  tools.same = (query) => {
    setAnswer({ ...answer, query })
    setLoading(false)
  }
  tools.fail = () => setLoading(false)
  const [here, setHere] = useState(true)
  tools.leave = () => setHere(false)
  const shared = {
    'aria-label': 'Person',
    showSearch: true,
    allowClear: true,
    filterOption: false,
    options: answer.options,
    loading: signal !== 'none' && loading,
    optionsFor: signal === 'query' ? answer.query : undefined,
    onSearch(query: string) {
      tools.asked.push(query)
      setLoading(true)
    },
  }
  return here && (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        setSent(sent + 1)
      }}
    >
      {kind === 'multiple' ? <ISelect {...shared} multiple value={value} onChange={setValue} /> : <ISelect {...shared} value={value[0] ?? null} onChange={(next) => setValue(next === undefined ? [] : [next])} />}
      <output data-testid="value">{JSON.stringify(kind === 'multiple' ? value : (value[0] ?? null))}</output>
      <output data-testid="sent">{sent}</output>
    </form>
  )
}
