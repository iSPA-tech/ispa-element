import './styles.ts'
import { ISelect } from '@ispa-tech/element-react'
import { useState } from 'react'
import { modelIs, send } from './record.ts'
import { searcher, type Option } from './searching.ts'

export default function Search() {
  const [book, setBook] = useState<string | null>(null)
  const [options, setOptions] = useState<Option[]>([])
  const [loading, setLoading] = useState(false)
  const [search] = useState(() => searcher(setOptions, setLoading))
  modelIs(() => ({ book }))
  return (
    <form aria-label="Lend" onSubmit={(event) => (event.preventDefault(), void send({ book }))}>
      <p><button type="submit">Save</button></p>
      {/* There is no search event: the page listens to the input. */}
      <ISelect name="book" aria-label="Book" showSearch loading={loading} options={options} value={book} onChange={(value) => setBook(value ?? null)} onInput={(event) => void search(event.currentTarget.value)} />
    </form>
  )
}
