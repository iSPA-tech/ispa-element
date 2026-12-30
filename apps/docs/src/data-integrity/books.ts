import { formatDate, parseDate } from '@ispa-tech/element-core'

export const SHELVES = [{ value: 'a', label: 'Shelf A' }, { value: 'b', label: 'Shelf B' }, { value: 'c', label: 'Shelf C' }]
/** 0 and false are values: a form must send them, and go back to them. */
export const FIRST = { title: 'Dune', copies: 0 as number | null, lent: false, score: 20, shelf: 'b' as string | null, due: '2026-01-15' as string | null }
export const readDay = (text: string | null) => (text ? parseDate(text, 'YYYY-MM-DD') : null)
export const writeDay = (date: Date | null | undefined) => (date ? formatDate(date, 'YYYY-MM-DD') : null)

export const ROWS = [
  { id: 1, copies: 1 as number | null, shelf: 'a' as string | null, lent: false },
  { id: 2, copies: 2 as number | null, shelf: 'b' as string | null, lent: false },
  { id: 3, copies: 3 as number | null, shelf: 'c' as string | null, lent: false },
]
export const rows = () => ROWS.map((row) => ({ ...row }))
