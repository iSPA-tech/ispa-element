import type { Day } from './dates'

export const CATEGORIES = ['Fiction', 'Science', 'History', 'Children', 'Travel', 'Arts'] as const
export type Category = (typeof CATEGORIES)[number]

export interface Book {
  id: string
  title: string
  author: string
  isbn: string
  category: Category
  year: number
  copies: number
}
export type BookInput = Omit<Book, 'id'>

export interface Reader {
  id: string
  card: string
  name: string
  email: string
  joined: Day
  status: 'active' | 'blocked'
}

/** What the desk types. The day of joining and the status are not typed. */
export type ReaderInput = Pick<Reader, 'name' | 'email' | 'card'>

export interface Loan {
  id: string
  bookId: string
  readerId: string
  borrowed: Day
  due: Day
  returned: Day | null
  renewals: number
}

export interface Activity {
  id: string
  /** An instant, as ISO text. */
  at: string
  text: string
}

export interface Library {
  books: Book[]
  readers: Reader[]
  loans: Loan[]
  activity: Activity[]
}
