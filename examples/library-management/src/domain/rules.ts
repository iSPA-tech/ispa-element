/** The rules of the library as plain functions. The screens ask them, and the fake server enforces them. */
import { addDays, daysBetween, isDay, type Day } from './dates'
import type { Book, Loan, Reader } from './types'

export const LOAN_LIMIT = 5
export const LOAN_DAYS = 14
export const MAX_RENEWALS = 2

export const isOpen = (loan: Loan) => loan.returned === null
export const openLoansOfBook = (bookId: string, loans: Loan[]) => loans.filter((l) => l.bookId === bookId && isOpen(l))
export const openLoansOfReader = (readerId: string, loans: Loan[]) => loans.filter((l) => l.readerId === readerId && isOpen(l))

/** Copies on the shelf: copies minus open loans, never below zero. */
export const availableCopies = (book: Pick<Book, 'id' | 'copies'>, loans: Loan[]) =>
  Math.max(0, book.copies - openLoansOfBook(book.id, loans).length)

/** Due today is not overdue: the book is late from the next day on. */
export const isOverdue = (loan: Loan, today: Day) => isOpen(loan) && loan.due < today
export const daysOverdue = (loan: Loan, today: Day) => (isOverdue(loan, today) ? daysBetween(loan.due, today) : 0)

export const dueDateFor = (borrowed: Day) => addDays(borrowed, LOAN_DAYS)

export function deleteRefusal(bookId: string, loans: Loan[]): string | null {
  const open = openLoansOfBook(bookId, loans).length
  if (!open) return null
  return `${open} ${open === 1 ? 'copy is' : 'copies are'} on loan. Take ${open === 1 ? 'it' : 'them'} back before you delete the book.`
}

export function copiesRefusal(bookId: string, copies: number, loans: Loan[]): string | null {
  if (!Number.isInteger(copies) || copies < 0) return 'Enter a whole number, 0 or more'
  const open = openLoansOfBook(bookId, loans).length
  return copies < open ? `${open} ${open === 1 ? 'copy is' : 'copies are'} on loan, so enter ${open} or more` : null
}

/** Why this reader cannot take any book today, or `null`. */
export function readerRefusal(reader: Reader, loans: Loan[]): string | null {
  if (reader.status === 'blocked') return `${reader.name} is blocked and cannot borrow`
  if (openLoansOfReader(reader.id, loans).length >= LOAN_LIMIT) return `${reader.name} already has ${LOAN_LIMIT} books, the most one reader can have`
  return null
}

export function bookRefusal(book: Book, loans: Loan[]): string | null {
  return availableCopies(book, loans) ? null : `No copy of “${book.title}” is on the shelf`
}

export function borrowDateRefusal(borrowed: unknown, today: Day): string | null {
  if (!isDay(borrowed)) return 'Choose the borrow date'
  return borrowed > today ? 'The borrow date cannot be in the future' : null
}

export function dueDateRefusal(borrowed: unknown, due: unknown, today: Day): string | null {
  if (!isDay(due)) return 'Choose the due date'
  if (isDay(borrowed) && due <= borrowed) return 'The due date must be after the borrow date'
  return due < today ? 'The due date cannot be in the past' : null
}

export function renewRefusal(loan: Loan, reader: Reader, today: Day): string | null {
  if (!isOpen(loan)) return 'The book is already back'
  if (isOverdue(loan, today)) return 'Overdue loans cannot be renewed'
  if (reader.status === 'blocked') return `${reader.name} is blocked`
  if (loan.renewals >= MAX_RENEWALS) return `Already renewed ${MAX_RENEWALS} times`
  return null
}

/** A renewal adds the loan period to the due date, not to today. */
export const renewed = (loan: Loan): Loan => ({ ...loan, due: addDays(loan.due, LOAN_DAYS), renewals: loan.renewals + 1 })

/** A second return changes nothing. */
export const returned = (loan: Loan, today: Day): Loan => (isOpen(loan) ? { ...loan, returned: today } : loan)

export const normalizeIsbn = (isbn: string) => isbn.replace(/[\s-]/g, '')
export const ISBN_PATTERN = /^97[89](?:[\s-]?\d){10}$/
