/**
 * The demo data. The books are real works in the public domain (every author died before 1930); the readers and every loan are
 * invented. Dates are relative to today, so the demo always has loans due and overdue, and the same day gives the same data.
 */
import { addDays, now, today } from '../domain/dates'
import { LOAN_DAYS, LOAN_LIMIT } from '../domain/rules'
import type { Activity, Book, Category, Library, Loan, Reader } from '../domain/types'

/** Title, author, category, year of the first publication, copies. */
const BOOKS: Array<[string, string, Category, number, number]> = [
  ['Don Quijote de la Mancha', 'Miguel de Cervantes', 'Fiction', 1605, 4],
  ['On the Origin of Species', 'Charles Darwin', 'Science', 1859, 3],
  ['Đại Việt sử ký toàn thư', 'Ngô Sĩ Liên', 'History', 1697, 2],
  ['Alice’s Adventures in Wonderland', 'Lewis Carroll', 'Children', 1865, 5],
  ['Travels with a Donkey in the Cévennes', 'Robert Louis Stevenson', 'Travel', 1879, 2],
  ['The Stones of Venice', 'John Ruskin', 'Arts', 1851, 1],
  ['Truyện Kiều', 'Nguyễn Du', 'Fiction', 1820, 3],
  ['The Chemical History of a Candle', 'Michael Faraday', 'Science', 1861, 2],
  ['The History of the Decline and Fall of the Roman Empire', 'Edward Gibbon', 'History', 1776, 3],
  ['Little Women', 'Louisa May Alcott', 'Children', 1868, 4],
  ['Personal Narrative of Travels to the Equinoctial Regions of the New Continent during the Years 1799–1804', 'Alexander von Humboldt', 'Travel', 1814, 1],
  ['The Seven Lamps of Architecture', 'John Ruskin', 'Arts', 1849, 2],
  ['Pride and Prejudice', 'Jane Austen', 'Fiction', 1813, 3],
  ['Micrographia', 'Robert Hooke', 'Science', 1665, 2],
  ['Comentarios reales de los incas', 'Inca Garcilaso de la Vega', 'History', 1609, 1],
  ['The Adventures of Pinocchio', 'Carlo Collodi', 'Children', 1883, 3],
  ['The Narrow Road to the Deep North', 'Matsuo Bashō', 'Travel', 1702, 2],
  ['Lives of the Most Excellent Painters, Sculptors, and Architects', 'Giorgio Vasari', 'Arts', 1550, 2],
  ['Frankenstein', 'Mary Shelley', 'Fiction', 1818, 4],
  ['Opticks', 'Isaac Newton', 'Science', 1704, 2],
  ['Phủ biên tạp lục', 'Lê Quý Đôn', 'History', 1776, 2],
  ['Black Beauty', 'Anna Sewell', 'Children', 1877, 3],
  ['Roughing It', 'Mark Twain', 'Travel', 1872, 0],
  ['The Elements of Drawing', 'John Ruskin', 'Arts', 1857, 1],
]

const READERS = [
  'Ada Brennholt', 'Milo Fenwright', 'Nguyễn Thị Minh Châu', 'Lucía Fernández Ortega', 'Trần Quốc Bảo', 'Kofi Amberlane',
  'Lê Hoàng Anh', 'Ren Takahara-Voss', 'Ottilie Grange', 'José Ignacio Muñoz', 'Yara Belmonte', 'Phạm Thu Hà',
  'Priya Nandakumar-Ellery', 'Íñigo Echeverría',
]
const BLOCKED = 8

/** An invented number with a wrong check digit on purpose, so that it is not the ISBN of any printed book. */
function isbn(index: number) {
  const body = `9781004${String(index * 7919).padStart(5, '0').slice(-5)}`
  const sum = [...body].reduce((total, digit, i) => total + Number(digit) * (i % 2 ? 3 : 1), 0)
  return `${body}${(15 - (sum % 10)) % 10}`
}
const address = (name: string) => `${name.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z]+/g, '.')}@example.org`

/** A loan in days from today. `back` is `null` while the book is out. */
interface Span { reader: number; book: number; borrowed: number; due: number; back: number | null; renewals: number }
const joined = (reader: number) => -900 + (reader - 1) * 47

const OPEN: Span[] = (
  [
    [1, 1, -24, 0], [1, 4, -6, 0], [2, 3, -18, 0], [3, 6, -15, 0], [4, 2, -14, 0], [5, 7, -28, 1],
    [6, 9, -5, 0], [6, 10, -5, 0], [6, 12, -5, 0], [6, 13, -5, 0], [6, 16, -5, 0],
    [8, 15, -30, 0], [9, 5, -30, 2], [10, 11, -2, 0], [11, 3, -3, 0], [12, 19, 0, 0],
  ] as const
).map(([reader, book, borrowed, renewals]) => ({ reader, book, borrowed, due: borrowed + LOAN_DAYS * (1 + renewals), back: null, renewals }))

/** A year of returned loans that keeps the rules of the library: never more copies out than there are, never too many books for one reader. */
function pastLoans(): Span[] {
  // A small generator with a fixed start: `Math.random` would give every visitor another library.
  let state = 20
  const pick = (below: number) => {
    state = (Math.imul(state, 1103515245) + 12345) & 0x7fffffff
    return (state >>> 12) % below
  }
  const all = [...OPEN]
  const outOn = (day: number, of: (span: Span) => boolean) => all.filter((s) => of(s) && s.borrowed <= day && (s.back === null || s.back > day)).length
  for (let reader = 1; reader <= READERS.length; reader++) {
    let day = Math.max(-360, joined(reader) + 2) + pick(25)
    for (;;) {
      const renewals = pick(5) ? 0 : 1
      const due = day + LOAN_DAYS * (1 + renewals)
      const late = pick(reader === BLOCKED ? 2 : 6) === 0
      const back = late ? due + 1 + pick(9) : due - pick(8)
      if (back > -1) break
      const days = Array.from({ length: back - day }, (_, i) => day + i)
      const first = pick(BOOKS.length)
      const book = BOOKS.map((_, i) => ((first + i) % BOOKS.length) + 1).find(
        (id) => !all.some((s) => s.reader === reader && s.book === id) && days.every((d) => outOn(d, (s) => s.book === id) < BOOKS[id - 1]![4]),
      )
      if (book && days.every((d) => outOn(d, (s) => s.reader === reader) < LOAN_LIMIT)) all.push({ reader, book, borrowed: day, due, back, renewals })
      day = back + 4 + pick(40)
    }
  }
  return all.slice(OPEN.length).sort((a, b) => a.borrowed - b.borrowed)
}

export function seed(): Library {
  const day = today()
  const books: Book[] = BOOKS.map(([title, author, category, year, copies], i) => ({ id: `b${i + 1}`, title, author, category, year, copies, isbn: isbn(i) }))
  const readers: Reader[] = READERS.map((name, i) => ({
    id: `r${i + 1}`,
    card: `LD-${1001 + i}`,
    name,
    email: address(name),
    joined: addDays(day, joined(i + 1)),
    status: i + 1 === BLOCKED ? 'blocked' : 'active',
  }))
  const spans = [...OPEN, ...pastLoans()]
  const loans: Loan[] = spans.map(({ reader, book, borrowed, due, back, renewals }, i) => ({
    id: `l${i + 1}`,
    readerId: `r${reader}`,
    bookId: `b${book}`,
    borrowed: addDays(day, borrowed),
    due: addDays(day, due),
    returned: back === null ? null : addDays(day, back),
    renewals,
  }))

  const reader = (id: number) => READERS[id - 1]!
  const book = (id: number) => BOOKS[id - 1]![0]
  const at = (days: number, hour: number, minute: number) => {
    const d = now()
    return new Date(d.getFullYear(), d.getMonth(), d.getDate() + days, hour, minute).toISOString()
  }
  // Just after midnight "a while ago" is still today, because the loan it tells of was made today.
  const aWhileAgo = new Date(Math.max(new Date(at(0, 0, 0)).getTime(), now().getTime() - 25 * 60_000)).toISOString()
  const returns = spans
    .filter((s) => s.back !== null)
    .sort((a, b) => b.back! - a.back!)
    .slice(0, 3)
    .map((s, i) => ({ at: at(s.back!, 11 + i, 12 + i * 17), text: `${reader(s.reader)} returned “${book(s.book)}”` }))
  const activity: Activity[] = [
    { at: aWhileAgo, text: `Lent “${book(19)}” to ${reader(12)}` },
    { at: at(-2, 15, 40), text: `Lent “${book(11)}” to ${reader(10)}` },
    { at: at(-3, 10, 5), text: `Lent “${book(3)}” to ${reader(11)}` },
    { at: at(-4, 16, 20), text: `Blocked the account of ${reader(BLOCKED)}` },
    ...returns,
  ]
    .sort((a, b) => b.at.localeCompare(a.at))
    .map((item, i) => ({ id: `a${i + 1}`, ...item }))
  return { books, readers, loans, activity }
}
