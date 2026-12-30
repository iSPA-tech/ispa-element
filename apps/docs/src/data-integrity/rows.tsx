import './styles.ts'
import { IInputNumber, ISelect, ISwitch } from '@ispa-tech/element-react'
import { useState } from 'react'
import { rows as first, SHELVES } from './books.ts'
import { modelIs, send } from './record.ts'

export default function Rows() {
  const [rows, setRows] = useState(first)
  modelIs(() => ({ rows }))
  const set = (id: number, part: Partial<(typeof rows)[number]>) => setRows((now) => now.map((row) => (row.id === id ? { ...row, ...part } : row)))
  return (
    <form aria-label="Rows" onSubmit={(event) => (event.preventDefault(), void send({ rows }))}>
      <p>
        <button type="submit">Save</button> <button type="button" onClick={() => setRows((now) => [now.at(-1)!, ...now.slice(0, -1)])}>Last first</button>{' '}
        <button type="button" onClick={() => setRows((now) => now.slice(1))}>Remove first</button>
      </p>
      {rows.map((row) => (
        <div key={row.id}>
          <IInputNumber name="copies" aria-label={`Copies ${row.id}`} value={row.copies} onChange={(copies) => set(row.id, { copies })} />
          <ISelect name="shelf" aria-label={`Shelf ${row.id}`} options={SHELVES} showSearch value={row.shelf} onChange={(shelf) => set(row.id, { shelf: shelf ?? null })} />
          <ISwitch aria-label={`Lent ${row.id}`} value={row.lent} onChange={(lent) => set(row.id, { lent })} />
        </div>
      ))}
    </form>
  )
}
