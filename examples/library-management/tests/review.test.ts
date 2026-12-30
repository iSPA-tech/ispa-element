// One test per finding of the independent review that lies in the rules or the data.
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createApi } from '../src/data/api'
import { load, STORAGE_KEY, type StorageLike } from '../src/data/store'
import { setClock } from '../src/domain/dates'
import { dueDateRefusal } from '../src/domain/rules'

function memory() {
  let value: string | null = null
  return { getItem: () => value, setItem: (_key: string, next: string) => void (value = next) }
}
const api = (storage: StorageLike) => createApi(storage, { delay: 0 })
const lend = { readerId: 'r7', bookId: 'b24', borrowed: '2026-06-15', due: '2026-06-29' }
const newBook = { title: 'Second Invented Book', author: 'Nobody', isbn: '9789999999999', category: 'Arts' as const, year: 2020, copies: 1 }

beforeEach(() => setClock(() => new Date(2026, 5, 15, 10)))
afterEach(() => setClock())

it('M2: a new book never takes over the history of a deleted one', async () => {
  const server = api(memory())
  const first = await server.saveBook(null, { ...newBook, title: 'First Invented Book', isbn: '9788888888888' })
  const loan = await server.lend({ ...lend, bookId: first.id })
  await server.returnLoan(loan.id)
  await server.removeBook(first.id)
  const second = await server.saveBook(null, newBook)
  expect(second.id).not.toBe(first.id)
  const history = (await server.reader('r7'))!.history.map((row) => row.title)
  expect(history).toContain('Removed book')
  expect(history).not.toContain('Second Invented Book')
})

it('M3: emptying the library is stored, and what is added then is listed', async () => {
  const server = api(memory())
  server.empty()
  await server.saveBook(null, newBook)
  expect((await server.books({ q: '', category: '', availability: '', page: 1 })).rows.map((b) => b.title)).toEqual(['Second Invented Book'])
})

it('S2: a second tab sees what the first one lent', async () => {
  const storage = memory()
  const one = api(storage)
  const two = api(storage)
  await one.lend(lend)
  await expect(two.lend({ ...lend, readerId: 'r14' })).rejects.toThrow()
  expect(load(storage).library.loans.filter((l) => l.bookId === 'b24' && !l.returned)).toHaveLength(1)
})

it('S3: a renewal for a due date that is no longer current is refused', async () => {
  const server = api(memory())
  await server.renew('l2', '2026-06-23')
  await expect(server.renew('l2', '2026-06-23')).rejects.toThrow('already')
  expect((await server.reader('r1'))!.open.find((l) => l.id === 'l2')!.renewals).toBe(1)
})

it('S4: a new loan cannot be due before today', () => {
  expect(dueDateRefusal('2026-06-01', '2026-06-10', '2026-06-15')).toContain('past')
  expect(dueDateRefusal('2026-06-01', '2026-06-15', '2026-06-15')).toBeNull()
})

describe('S5: data that names what is not there is damaged', () => {
  it.each([
    ['a loan of an unknown reader', (data: any) => (data.loans[0].readerId = 'nobody')],
    ['negative copies', (data: any) => (data.books[0].copies = -1)],
  ])('%s', (_name, damage) => {
    const storage = memory()
    load(storage)
    const data = JSON.parse(storage.getItem()!)
    damage(data)
    storage.setItem(STORAGE_KEY, JSON.stringify(data))
    expect(load(storage).recovered).toBe(true)
  })
})

describe('S6: storage that fails', () => {
  it('keeps the data as it was when the write fails', async () => {
    const inner = memory()
    let full = false
    const server = api({ getItem: inner.getItem, setItem: (k, v) => { if (full) throw new Error('quota'); inner.setItem(k, v) } })
    full = true
    await expect(server.returnLoan('l1')).rejects.toThrow()
    expect((await server.reader('r1'))!.open.map((l) => l.id)).toContain('l1')
  })

  it('works in memory when storage cannot be used', async () => {
    const blocked = () => { throw new Error('blocked') }
    const server = api({ getItem: blocked, setItem: blocked })
    expect(server.persistent).toBe(false)
    await server.returnLoan('l1')
    expect((await server.reader('r1'))!.open.map((l) => l.id)).not.toContain('l1')
  })
})

it('S10: a straight apostrophe and a missing accent still find the book', async () => {
  const server = api(memory())
  const search = async (q: string) => (await server.books({ q, category: '', availability: '', page: 1 })).total
  expect(await search("cartographer's")).toBe(1)
  await server.saveBook(null, { ...newBook, title: 'Café at the Édge' })
  expect(await search('cafe at the edge')).toBe(1)
})
