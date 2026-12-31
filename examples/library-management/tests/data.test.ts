import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createApi, FieldError, ServerError } from '../src/data/api'
import { load, STORAGE_KEY, type StorageLike } from '../src/data/store'
import { setClock } from '../src/domain/dates'
import { availableCopies, openLoansOfReader } from '../src/domain/rules'

function memory(initial?: string): StorageLike {
  let value = initial ?? null
  return { getItem: () => value, setItem: (_key, next) => void (value = next) }
}
const fresh = () => {
  const storage = memory()
  return { storage, api: createApi(storage, { delay: 0 }) }
}

beforeEach(() => setClock(() => new Date(2026, 5, 15, 10)))
afterEach(() => setClock())

describe('storage', () => {
  it('starts with the demo data and keeps it', () => {
    const storage = memory()
    expect(load(storage).recovered).toBe(false)
    expect(JSON.parse(storage.getItem(STORAGE_KEY)!).version).toBe(1)
    expect(load(storage).recovered).toBe(false)
  })

  it.each(['not json', '{}', 'null', '{"version":0}', '{"version":1,"books":[{}],"readers":[],"loans":[],"activity":[]}'])('replaces damaged data: %s', (text) => {
    const result = load(memory(text))
    expect(result.recovered).toBe(true)
    expect(result.library.books.length).toBeGreaterThan(10)
  })

  it('keeps changes over a reload and forgets them on reset', async () => {
    const { storage, api } = fresh()
    await api.returnLoan('l1')
    expect(load(storage).library.loans[0]!.returned).toBe('2026-06-15')
    api.reset()
    expect(load(storage).library.loans[0]!.returned).toBeNull()
  })
})

describe('the server enforces the rules', () => {
  const lend = { readerId: 'r7', bookId: 'b1', borrowed: '2026-06-15', due: '2026-06-29' }

  it('lends and takes a copy from the shelf', async () => {
    const { storage, api } = fresh()
    const before = (await api.book('b1'))!.available
    await api.lend(lend)
    expect((await api.book('b1'))!.available).toBe(before - 1)
    const { loans } = load(storage).library
    expect(openLoansOfReader('r7', loans)).toHaveLength(1)
  })

  it.each([
    ['a blocked reader', { readerId: 'r8' }, 'readerId'],
    ['a reader at the limit', { readerId: 'r6' }, 'readerId'],
    ['a book without a free copy', { bookId: 'b23' }, 'bookId'],
    ['a due date on the borrow date', { due: '2026-06-15' }, 'due'],
    ['a borrow date in the future', { borrowed: '2026-06-16' }, 'borrowed'],
  ])('refuses %s', async (_name, change, field) => {
    const { api } = fresh()
    const error = await api.lend({ ...lend, ...change }).catch((e: unknown) => e)
    expect(error).toBeInstanceOf(FieldError)
    expect(Object.keys((error as FieldError).fields)).toContain(field)
  })

  it('refuses a duplicate ISBN and copies below the open loans', async () => {
    const { api } = fresh()
    const book = (await api.book('b1'))!
    const other = (await api.book('b2'))!
    const error = (await api.saveBook('b1', { ...book, isbn: other.isbn, copies: 0 }).catch((e: unknown) => e)) as FieldError
    expect(Object.keys(error.fields).sort()).toEqual(['copies', 'isbn'])
  })

  it('adds and edits a reader, and refuses a taken email or card without a change', async () => {
    const { storage, api } = fresh()
    const input = { name: ' Nela Invented ', email: 'nela@example.org', card: 'ld-1015' }
    expect(await api.nextCard()).toBe('LD-1015')
    const added = await api.saveReader(null, input)
    expect(added).toMatchObject({ name: 'Nela Invented', card: 'LD-1015', joined: '2026-06-15', status: 'active', open: 0 })
    const before = storage.getItem(STORAGE_KEY)
    const error = (await api.saveReader(added.id, { ...input, email: 'ADA.brennholt@example.org', card: 'LD-1001' }).catch((e: unknown) => e)) as FieldError
    expect(Object.keys(error.fields)).toEqual(['email', 'card'])
    expect(storage.getItem(STORAGE_KEY)).toBe(before)
    // An edit keeps the day of joining, the status and the loans.
    expect(await api.saveReader('r8', { name: 'Ren Renamed', email: 'ren@example.org', card: 'LD-1008' })).toMatchObject({ status: 'blocked', open: 1 })
    expect((await api.loans({ q: 'Ren Renamed', view: 'open', page: 1 })).total).toBe(1)
  })

  it('refuses to delete a book on loan', async () => {
    const { storage, api } = fresh()
    await expect(api.removeBook('b1')).rejects.toBeInstanceOf(ServerError)
    await api.removeBook('b24')
    const { books, loans } = load(storage).library
    expect(books.find((b) => b.id === 'b24')).toBeUndefined()
    expect(availableCopies(books.find((b) => b.id === 'b1')!, loans)).toBe(3)
  })

  it('returns once: a second return changes nothing and notes nothing', async () => {
    const { storage, api } = fresh()
    await api.returnLoan('l1')
    const after = storage.getItem(STORAGE_KEY)
    await api.returnLoan('l1')
    expect(storage.getItem(STORAGE_KEY)).toBe(after)
  })

  it('refuses to renew an overdue loan', async () => {
    const { api } = fresh()
    const open = (await api.reader('r1'))!.open
    const due = (id: string) => open.find((l) => l.id === id)!.due
    await expect(api.renew('l1', due('l1'))).rejects.toThrow('Overdue')
    await expect(api.renew('l2', due('l2'))).resolves.toMatchObject({ due: '2026-07-07', renewals: 1 })
  })

  it('changes nothing when saving fails', async () => {
    const { storage, api } = fresh()
    const before = storage.getItem(STORAGE_KEY)
    api.setMode('fail-write')
    await expect(api.returnLoan('l1')).rejects.toBeInstanceOf(ServerError)
    expect(storage.getItem(STORAGE_KEY)).toBe(before)
  })
})

describe('the page of a book', () => {
  it('tells who has it and who had it, newest return first', async () => {
    const { api } = fresh()
    const page = (await api.bookPage('b3'))!
    expect(page.book).toMatchObject({ copies: 2, available: 0, onLoan: 2 })
    expect(page.open.map((l) => l.reader)).toEqual(['Milo Fenwright', 'Yara Belmonte'])
    const returns = page.history.map((l) => l.returned!)
    expect(returns.length).toBeGreaterThan(0)
    expect(returns).toEqual([...returns].sort().reverse())
    await api.returnLoan(page.open[0]!.id)
    const after = (await api.bookPage('b3'))!
    // Due four days ago: the return is late, in days.
    expect(after.history[0]).toMatchObject({ reader: 'Milo Fenwright', returned: '2026-06-15', daysReturnedLate: 4, overdueDays: 0 })
  })

  it('is null for an unknown book, and a deleted book is marked in the loans', async () => {
    const { api } = fresh()
    expect(await api.bookPage('nothing')).toBeNull()
    await api.removeBook('b24')
    const { rows } = await api.loans({ q: 'Removed book', view: 'returned', page: 1 })
    expect(rows.length).toBeGreaterThan(0)
    expect(rows.every((l) => l.removed)).toBe(true)
  })
})

it('an answer about loans names the view it belongs to', async () => {
  const { api } = fresh()
  expect((await api.loans({ q: '', view: 'returned', page: 1 })).view).toBe('returned')
})
