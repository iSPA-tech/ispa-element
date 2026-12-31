/**
 * A fake server: it answers after a delay, can fail on request, enforces the rules and keeps the data in the browser.
 * `?simulate=fail-read|fail-write|slow` starts in a mode.
 */
import { formatDay, now, today } from '../domain/dates'
import {
  availableCopies, bookRefusal, borrowDateRefusal, copiesRefusal, daysOverdue, daysReturnedLate, deleteRefusal, dueDateRefusal, isOpen, isOverdue,
  nextCard, normalizeIsbn, normalizeReader, openLoansOfReader, readerInputRefusals, readerRefusal, renewed, renewRefusal, returned, yearRefusal,
} from '../domain/rules'
import type { Book, BookInput, Library, Loan, Reader, ReaderInput } from '../domain/types'
import { load, save, type StorageLike } from './store'
import { seed } from './seed'

export const SIMULATE_LABELS = { normal: 'Server: normal', slow: 'Server: slow', 'fail-read': 'Server: loading fails', 'fail-write': 'Server: saving fails' } as const
export type SimulateMode = keyof typeof SIMULATE_LABELS

export class ServerError extends Error {}
/** A value the server refuses, per field. */
export class FieldError extends Error {
  constructor(readonly fields: Record<string, string>) {
    super('Refused')
  }
}

export const PAGE_SIZE = 10

export interface BookRow extends Book { available: number; onLoan: number }
export interface ReaderRow extends Reader { open: number; overdue: number }
export interface LoanRow extends Loan { title: string; /** The book is no longer in the library. */ removed: boolean; daysReturnedLate: number; reader: string; card: string; overdueDays: number; renewRefusal: string | null }
export interface Page<T> { rows: T[]; total: number; all: number }

export type LoanView = 'open' | 'overdue' | 'due-today' | 'returned'

/** Accents, typographic apostrophes and case do not count in a search. `đ` is a letter of its own, which no normalization takes apart. */
const fold = (text: string) => text.normalize('NFKD').replace(/\p{M}/gu, '').replace(/[đĐ]/g, 'd').replace(/[‘’]/g, "'").toLowerCase()
const has = (needle: string, ...haystack: string[]) => {
  const n = fold(needle.trim())
  return !n || haystack.some((text) => fold(text).includes(n))
}
function paged<T>(all: T[], found: T[], page: number, size = PAGE_SIZE): Page<T> {
  return { rows: found.slice((page - 1) * size, page * size), total: found.length, all: all.length }
}

export function createApi(storage: StorageLike, options: { delay?: number; mode?: SimulateMode } = {}) {
  let library: Library
  let recovered = false
  /** False when the browser refuses storage: the data then lives only in this page. */
  let persistent = true
  try {
    ;({ library, recovered } = load(storage))
  } catch {
    persistent = false
    library = seed()
  }
  /** Another tab may have written since: every request starts from what is stored. */
  const refresh = () => void (persistent && ({ library } = load(storage)))
  const keep = (next: Library) => {
    try {
      if (persistent) save(storage, next)
    } catch {
      throw new ServerError('The server could not save. Try again.')
    }
    library = next
  }
  let mode: SimulateMode = options.mode ?? 'normal'
  const delay = options.delay ?? 250
  const calls: string[] = []
  const slowNext = new Map<string, number>()

  const wait = (name: string) => {
    calls.push(name)
    const extra = slowNext.get(name)
    slowNext.delete(name)
    return new Promise((resolve) => setTimeout(resolve, extra ?? (mode === 'slow' ? 1500 : delay)))
  }
  async function read<T>(name: string, get: (data: Library) => T): Promise<T> {
    await wait(name)
    if (mode === 'fail-read') throw new ServerError('The server did not answer')
    refresh()
    // A copy, as from a real server: the screen cannot change the stored data.
    return structuredClone(get(library))
  }
  async function write<T>(name: string, change: (draft: Library) => T): Promise<T> {
    await wait(name)
    if (mode === 'fail-write') throw new ServerError('The server could not save. Try again.')
    refresh()
    const draft = structuredClone(library)
    const result = change(draft)
    keep(draft)
    return structuredClone(result)
  }

  const note = (data: Library, text: string) => {
    data.activity = [{ id: `a${now().getTime()}-${data.activity.length}`, at: now().toISOString(), text }, ...data.activity].slice(0, 30)
  }
  const find = <T extends { id: string }>(list: T[], id: string, what: string) => {
    const found = list.find((item) => item.id === id)
    if (!found) throw new ServerError(`This ${what} no longer exists`)
    return found
  }
  const nextId = (prefix: string, list: Array<{ id: string }>) => `${prefix}${Math.max(0, ...list.map((i) => Number(i.id.slice(prefix.length)) || 0)) + 1}`

  const bookRow = (data: Library, book: Book): BookRow => {
    const available = availableCopies(book, data.loans)
    return { ...book, available, onLoan: data.loans.filter((l) => l.bookId === book.id && isOpen(l)).length }
  }
  const readerRow = (data: Library, reader: Reader): ReaderRow => {
    const open = openLoansOfReader(reader.id, data.loans)
    return { ...reader, open: open.length, overdue: open.filter((l) => isOverdue(l, today())).length }
  }
  const loanRow = (data: Library, loan: Loan): LoanRow => {
    const reader = data.readers.find((r) => r.id === loan.readerId)!
    const book = data.books.find((b) => b.id === loan.bookId)
    return {
      ...loan,
      title: book?.title ?? 'Removed book',
      removed: !book,
      reader: reader.name,
      card: reader.card,
      overdueDays: daysOverdue(loan, today()),
      daysReturnedLate: daysReturnedLate(loan),
      renewRefusal: renewRefusal(loan, reader, today()),
    }
  }
  const byDue = (a: Loan, b: Loan) => a.due.localeCompare(b.due) || a.id.localeCompare(b.id)
  const byReturn = (a: Loan, b: Loan) => b.returned!.localeCompare(a.returned!) || b.due.localeCompare(a.due)
  /** What the page of a reader or of a book shows of its loans. */
  const openAndPast = (data: Library, loans: Loan[]) => ({
    open: loans.filter(isOpen).sort(byDue).map((l) => loanRow(data, l)),
    history: loans.filter((l) => !isOpen(l)).sort(byReturn).map((l) => loanRow(data, l)),
  })

  return {
    calls,
    get mode() {
      return mode
    },
    setMode: (next: SimulateMode) => void (mode = next),
    /** Makes the next request of one kind slow, to test answers that arrive out of order. */
    delayNext: (name: string, ms: number) => void slowNext.set(name, ms),
    /** True once, when the stored data was damaged and replaced. */
    takeRecovered: () => {
      const was = recovered
      recovered = false
      return was
    },
    get persistent() {
      return persistent
    },
    reset: () => keep(seed()),
    empty: () => keep({ books: [], readers: library.readers, loans: [], activity: [] }),

    dashboard: () =>
      read('dashboard', (data) => {
        const open = data.loans.filter(isOpen)
        const rows = open.sort(byDue).map((l) => loanRow(data, l))
        return {
          titles: data.books.length,
          onLoan: open.length,
          overdue: rows.filter((l) => l.overdueDays > 0),
          dueToday: rows.filter((l) => l.due === today()),
          activity: data.activity.slice(0, 6),
        }
      }),

    books: (query: { q: string; category: string; availability: string; page: number }) =>
      read('books', (data) => {
        const found = data.books
          .map((b) => bookRow(data, b))
          .filter((b) => has(query.q, b.title, b.author) || (normalizeIsbn(query.q).length >= 3 && b.isbn.includes(normalizeIsbn(query.q))))
          .filter((b) => !query.category || b.category === query.category)
          .filter((b) => !query.availability || (query.availability === 'available' ? b.available > 0 : b.available === 0))
          .sort((a, b) => a.title.localeCompare(b.title))
        return paged(data.books as unknown as BookRow[], found, query.page)
      }),

    book: (id: string) => read('book', (data) => {
      const book = data.books.find((b) => b.id === id)
      return book ? bookRow(data, book) : null
    }),

    /** Everything about one book: its details, who has it and who had it. */
    bookPage: (id: string) =>
      read('bookPage', (data) => {
        const book = data.books.find((b) => b.id === id)
        return book ? { book: bookRow(data, book), ...openAndPast(data, data.loans.filter((l) => l.bookId === id)) } : null
      }),

    saveBook: (id: string | null, input: BookInput) =>
      write('saveBook', (data) => {
        const isbn = normalizeIsbn(input.isbn)
        const fields: Record<string, string> = {}
        const twin = data.books.find((b) => b.isbn === isbn && b.id !== id)
        if (twin) fields.isbn = `“${twin.title}” already has this ISBN`
        const copies = copiesRefusal(id ?? '', input.copies, data.loans)
        if (copies) fields.copies = copies
        const year = yearRefusal(input.year, today())
        if (year) fields.year = year
        if (Object.keys(fields).length) throw new FieldError(fields)
        const book: Book = { ...input, title: input.title.trim(), author: input.author.trim(), isbn, id: id ?? nextId('b', [...data.books, ...data.loans.map((l) => ({ id: l.bookId }))]) }
        if (id) Object.assign(find(data.books, id, 'book'), book)
        else data.books.push(book)
        note(data, `${id ? 'Edited' : 'Added'} “${book.title}”`)
        return bookRow(data, book)
      }),

    removeBook: (id: string) =>
      write('removeBook', (data) => {
        const book = find(data.books, id, 'book')
        const refusal = deleteRefusal(id, data.loans)
        if (refusal) throw new ServerError(refusal)
        data.books = data.books.filter((b) => b.id !== id)
        note(data, `Deleted “${book.title}”`)
      }),

    readers: (query: { q: string; status: string; page: number }) =>
      read('readers', (data) => {
        const found = data.readers
          .filter((r) => has(query.q, r.name, r.card, r.email))
          .filter((r) => !query.status || r.status === query.status)
          .map((r) => readerRow(data, r))
          .sort((a, b) => a.name.localeCompare(b.name))
        return paged(data.readers as unknown as ReaderRow[], found, query.page)
      }),

    reader: (id: string) =>
      read('reader', (data) => {
        const reader = data.readers.find((r) => r.id === id)
        if (!reader) return null
        return {
          reader: readerRow(data, reader),
          refusal: readerRefusal(reader, data.loans),
          ...openAndPast(data, data.loans.filter((l) => l.readerId === id)),
        }
      }),

    nextCard: () => read('nextCard', (data) => nextCard(data.readers)),

    saveReader: (id: string | null, input: ReaderInput) =>
      write('saveReader', (data) => {
        const fields = readerInputRefusals(id, input, data.readers)
        if (Object.keys(fields).length) throw new FieldError(fields)
        const reader: Reader = id
          ? Object.assign(find(data.readers, id, 'reader'), normalizeReader(input))
          : { ...normalizeReader(input), id: nextId('r', data.readers), joined: today(), status: 'active' }
        if (!id) data.readers.push(reader)
        note(data, `${id ? 'Edited' : 'Added'} the reader ${reader.name}`)
        return readerRow(data, reader)
      }),

    setReaderStatus: (id: string, status: Reader['status']) =>
      write('setReaderStatus', (data) => {
        const reader = find(data.readers, id, 'reader')
        reader.status = status
        note(data, `${status === 'blocked' ? 'Blocked' : 'Unblocked'} the account of ${reader.name}`)
      }),

    loans: (query: { q: string; view: LoanView; page: number }) =>
      read('loans', (data) => {
        const inView = data.loans.filter((l) =>
          query.view === 'returned' ? !isOpen(l)
          : query.view === 'overdue' ? isOverdue(l, today())
          : query.view === 'due-today' ? isOpen(l) && l.due === today()
          : isOpen(l))
        const found = inView
          .sort(query.view === 'returned' ? byReturn : byDue)
          .map((l) => loanRow(data, l))
          .filter((l) => has(query.q, l.reader, l.card, l.title, data.books.find((b) => b.id === l.bookId)?.isbn ?? ''))
        // The view goes with the rows: a screen that still shows the last answer shows it under the headings of its view.
        return { ...paged(data.loans as unknown as LoanRow[], found, query.page), view: query.view }
      }),

    lend: (input: { readerId: string; bookId: string; borrowed: string; due: string }) =>
      write('lend', (data) => {
        const reader = find(data.readers, input.readerId, 'reader')
        const book = find(data.books, input.bookId, 'book')
        const fields: Record<string, string> = {}
        const readerWhy = readerRefusal(reader, data.loans)
        if (readerWhy) fields.readerId = readerWhy
        const bookWhy = bookRefusal(book, data.loans)
        if (bookWhy) fields.bookId = bookWhy
        const borrowedWhy = borrowDateRefusal(input.borrowed, today())
        if (borrowedWhy) fields.borrowed = borrowedWhy
        const dueWhy = dueDateRefusal(input.borrowed, input.due, today())
        if (dueWhy) fields.due = dueWhy
        if (Object.keys(fields).length) throw new FieldError(fields)
        const loan: Loan = { ...input, id: nextId('l', data.loans), returned: null, renewals: 0 }
        data.loans.push(loan)
        note(data, `Lent “${book.title}” to ${reader.name}`)
        return loan
      }),

    /** `due` is the date the person saw: a loan renewed meanwhile is not renewed a second time. */
    renew: (id: string, due: string) =>
      write('renew', (data) => {
        const loan = find(data.loans, id, 'loan')
        if (loan.due !== due) throw new ServerError('This loan was already renewed')
        const reader = find(data.readers, loan.readerId, 'reader')
        const refusal = renewRefusal(loan, reader, today())
        if (refusal) throw new ServerError(refusal)
        const next = renewed(loan)
        Object.assign(loan, next)
        note(data, `${reader.name} renewed “${data.books.find((b) => b.id === loan.bookId)?.title}” until ${formatDay(next.due)}`)
        return next
      }),

    returnLoan: (id: string) =>
      write('returnLoan', (data) => {
        const loan = find(data.loans, id, 'loan')
        if (!isOpen(loan)) return loan
        Object.assign(loan, returned(loan, today()))
        note(data, `${data.readers.find((r) => r.id === loan.readerId)?.name} returned “${data.books.find((b) => b.id === loan.bookId)?.title}”`)
        return loan
      }),
  }
}
export type Api = ReturnType<typeof createApi>
