/** The library in `localStorage`, with a version number. Data that cannot be read is replaced by the demo data. */
import { isDay } from '../domain/dates'
import { CATEGORIES, type Library } from '../domain/types'
import { seed } from './seed'

export const STORAGE_KEY = 'library-desk'
export const STORAGE_VERSION = 1

export type StorageLike = Pick<Storage, 'getItem' | 'setItem'>

type Row = Record<string, unknown>
const rows = (value: unknown, ok: (row: Row) => boolean) =>
  Array.isArray(value) && value.every((row) => typeof row === 'object' && row !== null && ok(row as Row))
const texts = (row: Row, ...keys: string[]) => keys.every((key) => typeof row[key] === 'string')

function isLibrary(data: unknown): data is Library {
  const d = data as Library | undefined
  return (
    !!d &&
    rows(d.books, (b) => texts(b, 'id', 'title', 'author', 'isbn') && CATEGORIES.includes(b.category as never) && Number.isInteger(b.copies) && (b.copies as number) >= 0 && Number.isInteger(b.year)) &&
    rows(d.readers, (r) => texts(r, 'id', 'card', 'name', 'email') && isDay(r.joined) && (r.status === 'active' || r.status === 'blocked')) &&
    rows(d.loans, (l) => texts(l, 'id', 'bookId', 'readerId') && isDay(l.borrowed) && isDay(l.due) && (l.returned === null || isDay(l.returned)) && Number.isInteger(l.renewals) && d.readers.some((r) => r.id === l.readerId)) &&
    rows(d.activity, (a) => texts(a, 'id', 'at', 'text') && !Number.isNaN(Date.parse(a.at as string)))
  )
}

export function save(storage: StorageLike, library: Library) {
  storage.setItem(STORAGE_KEY, JSON.stringify({ version: STORAGE_VERSION, ...library }))
}

/** `recovered` is true when something was stored and had to be thrown away. */
export function load(storage: StorageLike): { library: Library; recovered: boolean } {
  const text = storage.getItem(STORAGE_KEY)
  if (text !== null) {
    try {
      const data = JSON.parse(text) as { version?: unknown }
      if (data.version === STORAGE_VERSION && isLibrary(data)) {
        const { books, readers, loans, activity } = data
        return { library: { books, readers, loans, activity }, recovered: false }
      }
    } catch {
      // Not JSON: handled like any other damage.
    }
  }
  const library = seed()
  save(storage, library)
  return { library, recovered: text !== null }
}
