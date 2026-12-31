// The demo data must keep the rules of the library on every single day of its year.
import { afterEach, beforeEach, expect, it } from 'vitest'
import { createApi } from '../src/data/api'
import { seed } from '../src/data/seed'
import { addDays, daysBetween, setClock, today } from '../src/domain/dates'
import { EMAIL_PATTERN, ISBN_PATTERN, LOAN_DAYS, LOAN_LIMIT, MAX_RENEWALS } from '../src/domain/rules'

beforeEach(() => setClock(() => new Date(2026, 5, 15, 10)))
afterEach(() => setClock())

it('is the same for everyone on the same day, and moves with the day', () => {
  const first = seed()
  expect(seed()).toEqual(first)
  setClock(() => new Date(2026, 5, 16, 10))
  expect(seed().loans.map((l) => addDays(l.borrowed, -1))).toEqual(first.loans.map((l) => l.borrowed))
})

it('has a year of history for every reader and for every book that has copies, some of it late', () => {
  const { books, readers, loans } = seed()
  const past = loans.filter((l) => l.returned)
  expect(daysBetween(past[0]!.borrowed, today())).toBeGreaterThan(300)
  for (const reader of readers) expect(past.filter((l) => l.readerId === reader.id).length, reader.name).toBeGreaterThanOrEqual(3)
  for (const book of books.filter((b) => b.copies)) expect(past.filter((l) => l.bookId === book.id).length, book.title).toBeGreaterThanOrEqual(1)
  const late = past.filter((l) => l.returned! > l.due).length
  expect(late).toBeGreaterThan(5)
  expect(late).toBeLessThan(past.length / 2)
})

it('keeps the rules: copies, books per reader, loan period, dates in order', () => {
  const { books, readers, loans } = seed()
  for (const loan of loans) {
    expect(daysBetween(loan.borrowed, loan.due)).toBe(LOAN_DAYS * (1 + loan.renewals))
    expect(loan.renewals).toBeLessThanOrEqual(MAX_RENEWALS)
    expect(loan.borrowed >= readers.find((r) => r.id === loan.readerId)!.joined).toBe(true)
    if (loan.returned) expect(loan.returned > loan.borrowed && loan.returned < today()).toBe(true)
  }
  for (let day = addDays(today(), -365); day <= today(); day = addDays(day, 1)) {
    const out = loans.filter((l) => l.borrowed <= day && (!l.returned || l.returned > day))
    for (const book of books) expect(out.filter((l) => l.bookId === book.id).length, `${book.title} on ${day}`).toBeLessThanOrEqual(book.copies)
    for (const reader of readers) expect(out.filter((l) => l.readerId === reader.id).length, `${reader.name} on ${day}`).toBeLessThanOrEqual(LOAN_LIMIT)
  }
})

it('has addresses, and ISBNs that belong to no printed book', () => {
  const { books, readers } = seed()
  expect(readers.map((r) => r.email)).toContain('inigo.echeverria@example.org')
  for (const reader of readers) expect(reader.email).toMatch(EMAIL_PATTERN)
  expect(new Set(books.map((b) => b.isbn)).size).toBe(books.length)
  for (const { isbn } of books) {
    expect(isbn).toMatch(ISBN_PATTERN)
    expect([...isbn].reduce((sum, digit, i) => sum + Number(digit) * (i % 2 ? 3 : 1), 0) % 10).not.toBe(0)
  }
})

it('tells of recent activity that agrees with the loans, newest first, also just after midnight', () => {
  for (const now of [new Date(2026, 5, 15, 10), new Date(2026, 5, 15, 0, 5)]) {
    setClock(() => now)
    const { activity, loans, books, readers } = seed()
    expect(activity.map((a) => a.at)).toEqual([...activity.map((a) => a.at)].sort().reverse())
    expect(new Date(activity[0]!.at).getDate()).toBe(15)
    for (const { at, text } of activity) {
      const lent = /^Lent “(.+)” to (.+)$/.exec(text)
      if (!lent) continue
      const loan = loans.find((l) => !l.returned && l.bookId === books.find((b) => b.title === lent[1])!.id && l.readerId === readers.find((r) => r.name === lent[2])!.id)!
      const d = new Date(at)
      expect(loan.borrowed).toBe(`2026-06-${d.getDate()}`)
    }
  }
})

it('finds Vietnamese and Spanish names without their accents', async () => {
  let value: string | null = null
  const api = createApi({ getItem: () => value, setItem: (_k, v) => void (value = v) }, { delay: 0 })
  const books = async (q: string) => (await api.books({ q, category: '', availability: '', page: 1 })).rows.map((b) => b.title)
  const readers = async (q: string) => (await api.readers({ q, status: '', page: 1 })).rows.map((r) => r.name)
  expect(await books('dai viet')).toEqual(['Đại Việt sử ký toàn thư'])
  expect(await books('le quy don')).toEqual(['Phủ biên tạp lục'])
  expect(await readers('nguyen thi')).toEqual(['Nguyễn Thị Minh Châu'])
  expect(await readers('munoz')).toEqual(['José Ignacio Muñoz'])
})
