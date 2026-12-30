/** Invented books and readers. Dates are relative to today, so the demo always has loans due and overdue. */
import { addDays, now, today } from '../domain/dates'
import type { Activity, Book, Category, Library, Loan, Reader } from '../domain/types'

const BOOKS: Array<[string, string, Category, number, number]> = [
  ['The Lantern Keeper of Varn', 'Odile Marchetti', 'Fiction', 2019, 4],
  ['A Field Guide to Quiet Rivers', 'Tobias Renfield', 'Science', 2021, 3],
  ['Salt Roads of the Old Coast', 'Imre Halloran', 'History', 2016, 2],
  ['Pip and the Paper Comet', 'Wren Ashby', 'Children', 2022, 5],
  ['Night Trains to Nowhere in Particular', 'Cassian Vell', 'Travel', 2018, 2],
  ['The Colour of Unfinished Rooms', 'Mirela Osk', 'Arts', 2020, 1],
  ['Winter at the Glass Orchard', 'Odile Marchetti', 'Fiction', 2023, 3],
  ['How Mountains Keep Time', 'Ferran Delacourt', 'Science', 2015, 2],
  ['The Cartographer’s Second Daughter', 'Imre Halloran', 'History', 2024, 3],
  ['Seven Small Foxes', 'Wren Ashby', 'Children', 2017, 4],
  ['Walking the Hedgerow Kingdoms of the Northern Valleys: A Very Patient Traveller’s Companion', 'Bartholomew Quillfeather-Sandoval', 'Travel', 2014, 1],
  ['Listening to Clay', 'Mirela Osk', 'Arts', 2022, 2],
  ['The Harbour of Borrowed Names', 'Saskia Varga', 'Fiction', 2021, 3],
  ['Moths, Lamps and Other Navigators', 'Tobias Renfield', 'Science', 2023, 2],
  ['An Atlas of Vanished Markets', 'Leopold Ferris', 'History', 2012, 1],
  ['The Umbrella Who Wanted Sun', 'Juniper Cole', 'Children', 2020, 3],
  ['Ferries, Bridges and Stubborn Islands', 'Cassian Vell', 'Travel', 2025, 2],
  ['Drawing with the Other Hand', 'Anselm Pryor', 'Arts', 2019, 2],
  ['Quiet Machines', 'Saskia Varga', 'Fiction', 2025, 4],
  ['The Weight of a Snowflake', 'Ferran Delacourt', 'Science', 2018, 2],
  ['Ledger of the Lost Guild', 'Leopold Ferris', 'History', 2021, 2],
  ['Bramble Learns to Whistle', 'Juniper Cole', 'Children', 2024, 3],
  ['Slow Maps', 'Anselm Pryor', 'Travel', 2023, 0],
  ['Songs for an Empty Theatre', 'Mirela Osk', 'Arts', 2016, 1],
]

const READERS = [
  'Ada Brennholt', 'Milo Fenwright', 'Saoirse Quillan', 'Dario Pellegrin', 'Hanne Vostrikova', 'Kofi Amberlane',
  'Lucinda Marrowby', 'Ren Takahara-Voss', 'Ottilie Grange', 'Casper Lindqvist', 'Yara Belmonte', 'Ignatius Thorncroft',
  'Priya Nandakumar-Ellery', 'Florian Ashcombe',
]

export function seed(): Library {
  const day = today()
  const books: Book[] = BOOKS.map(([title, author, category, year, copies], i) => ({
    id: `b${i + 1}`,
    title,
    author,
    category,
    year,
    copies,
    isbn: `9781${String(4000000 + i * 7919).padStart(9, '0')}`,
  }))
  const readers: Reader[] = READERS.map((name, i) => ({
    id: `r${i + 1}`,
    card: `LD-${1001 + i}`,
    name,
    email: `${name.toLowerCase().replace(/[^a-z]+/g, '.')}@example.org`,
    joined: addDays(day, -900 + i * 47),
    status: i === 7 ? 'blocked' : 'active',
  }))

  let next = 0
  /** `due` and `back` are days from today. */
  const loan = (reader: number, book: number, borrowed: number, due: number, back: number | null = null, renewals = 0): Loan => ({
    id: `l${++next}`,
    readerId: `r${reader}`,
    bookId: `b${book}`,
    borrowed: addDays(day, borrowed),
    due: addDays(day, due),
    returned: back === null ? null : addDays(day, back),
    renewals,
  })
  const loans: Loan[] = [
    loan(1, 1, -24, -10),
    loan(1, 4, -6, 8),
    loan(2, 3, -18, -4),
    loan(3, 6, -15, -1),
    loan(4, 2, -14, 0),
    loan(5, 7, -14, 0, null, 1),
    loan(6, 9, -5, 9),
    loan(6, 10, -5, 9),
    loan(6, 12, -5, 9),
    loan(6, 13, -5, 9),
    loan(6, 16, -5, 9),
    loan(8, 15, -30, -16),
    loan(9, 5, -30, 12, null, 2),
    loan(10, 11, -2, 12),
    loan(11, 3, -3, 11),
    loan(12, 19, -1, 13),
    loan(1, 2, -60, -46, -48),
    loan(1, 8, -90, -76, -70),
    loan(2, 14, -40, -26, -27),
    loan(7, 1, -33, -19, -20),
    loan(13, 18, -21, -7, -8),
  ]
  const at = (minutesAgo: number) => new Date(now().getTime() - minutesAgo * 60_000).toISOString()
  const activity: Activity[] = [
    { id: 'a1', at: at(25), text: 'Lent “Quiet Machines” to Ignatius Thorncroft' },
    { id: 'a2', at: at(190), text: 'Ottilie Grange renewed “Night Trains to Nowhere in Particular”' },
    { id: 'a3', at: at(1500), text: 'Casper Lindqvist borrowed “Walking the Hedgerow Kingdoms of the Northern Valleys: A Very Patient Traveller’s Companion”' },
    { id: 'a4', at: at(2900), text: 'Blocked the account of Ren Takahara-Voss' },
  ]
  return { books, readers, loans, activity }
}
