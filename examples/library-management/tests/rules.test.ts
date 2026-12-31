import { afterEach, describe, expect, it } from 'vitest'
import { addDays, dayFromNumbers, daysBetween, formatDay, formatMoment, isDay, setClock, today } from '../src/domain/dates'
import {
  CARD_PATTERN, nextCard, readerInputRefusals, yearRefusal,
  availableCopies, borrowDateRefusal, copiesRefusal, daysOverdue, daysReturnedLate, deleteRefusal, dueDateFor, dueDateRefusal, earliestDue, isOverdue,
  ISBN_PATTERN, LOAN_LIMIT, MAX_RENEWALS, readerRefusal, renewed, renewRefusal, returned,
} from '../src/domain/rules'
import type { Loan, Reader } from '../src/domain/types'

const loan = (over: Partial<Loan> = {}): Loan => ({ id: 'l1', bookId: 'b1', readerId: 'r1', borrowed: '2026-03-01', due: '2026-03-15', returned: null, renewals: 0, ...over })
const reader: Reader = { id: 'r1', card: 'LD-1', name: 'Test Reader', email: 't@example.org', joined: '2025-01-01', status: 'active' }

afterEach(() => setClock())

describe('calendar days', () => {
  it('takes today from the clock, as the local date', () => {
    setClock(() => new Date(2026, 2, 29, 0, 5))
    expect(today()).toBe('2026-03-29')
    setClock(() => new Date(2026, 11, 31, 23, 55))
    expect(today()).toBe('2026-12-31')
  })

  it('adds days across months, years, leap days and summer time', () => {
    expect(addDays('2026-12-25', 14)).toBe('2027-01-08')
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29')
    expect(addDays('2026-03-28', 2)).toBe('2026-03-30')
    expect(daysBetween('2026-03-01', '2026-04-01')).toBe(31)
  })

  it('refuses days that do not exist', () => {
    expect(isDay('2026-02-30')).toBe(false)
    expect(isDay('2026-2-3')).toBe(false)
    expect(isDay('2026-02-28')).toBe(true)
  })
})

describe('dates in words and in numbers', () => {
  it('writes a day and an instant in one form', () => {
    expect(formatDay('2026-12-31')).toBe('31 Dec 2026')
    expect(formatMoment(new Date(2026, 0, 5, 9, 7).toISOString())).toBe('5 Jan 2026, 09:07')
  })

  it('reads day, month and year typed as numbers, and nothing else', () => {
    expect(dayFromNumbers('31/12/2026')).toBe('2026-12-31')
    expect(dayFromNumbers(' 1.2.27 ')).toBe('2027-02-01')
    for (const text of ['31/02/2027', '12/31/2026', '2026-12-31', '31/12', '31 Dec 2026', '']) expect(dayFromNumbers(text), text).toBeNull()
  })
})

describe('copies', () => {
  it('are the copies minus the open loans, never below zero', () => {
    const loans = [loan(), loan({ id: 'l2' }), loan({ id: 'l3', returned: '2026-03-02' })]
    expect(availableCopies({ id: 'b1', copies: 3 }, loans)).toBe(1)
    expect(availableCopies({ id: 'b1', copies: 1 }, loans)).toBe(0)
  })

  it('keeps a book with open loans from being deleted', () => {
    expect(deleteRefusal('b1', [loan()])).toContain('1 copy is on loan')
    expect(deleteRefusal('b1', [loan({ returned: '2026-03-02' })])).toBeNull()
  })

  it('keeps the copies from being set below the open loans', () => {
    const loans = [loan(), loan({ id: 'l2' })]
    expect(copiesRefusal('b1', 1, loans)).toContain('enter 2 or more')
    expect(copiesRefusal('b1', 2, loans)).toBeNull()
    expect(copiesRefusal('b1', -1, [])).not.toBeNull()
    expect(copiesRefusal('b1', 1.5, [])).not.toBeNull()
  })
})

describe('borrowing', () => {
  it('is refused to a blocked reader', () => {
    expect(readerRefusal({ ...reader, status: 'blocked' }, [])).toContain('blocked')
    expect(readerRefusal(reader, [])).toBeNull()
  })

  it('has a limit per reader; returned books do not count', () => {
    const loans = Array.from({ length: LOAN_LIMIT }, (_, i) => loan({ id: `l${i}` }))
    expect(readerRefusal(reader, loans)).toContain(`${LOAN_LIMIT} books`)
    expect(readerRefusal(reader, [...loans.slice(1), loan({ returned: '2026-03-02' })])).toBeNull()
  })

  it('needs a due date after the borrow date, and no borrow date in the future', () => {
    expect(dueDateRefusal('2026-03-01', '2026-03-01', '2026-03-01')).toContain('after')
    expect(dueDateRefusal('2026-03-01', '2026-02-28', '2026-03-01')).toContain('after')
    expect(dueDateRefusal('2026-03-01', '2026-03-02', '2026-03-01')).toBeNull()
    expect(dueDateRefusal('2026-03-01', undefined, '2026-03-01')).not.toBeNull()
    expect(borrowDateRefusal('2026-03-02', '2026-03-01')).toContain('future')
    expect(borrowDateRefusal('2026-03-01', '2026-03-01')).toBeNull()
    expect(dueDateFor('2026-03-01')).toBe('2026-03-15')
  })
})

describe('overdue and renewal', () => {
  it('is overdue from the day after the due date, computed from the clock', () => {
    setClock(() => new Date(2026, 2, 15, 12))
    expect(isOverdue(loan(), today())).toBe(false)
    setClock(() => new Date(2026, 2, 18, 12))
    expect(isOverdue(loan(), today())).toBe(true)
    expect(daysOverdue(loan(), today())).toBe(3)
    expect(isOverdue(loan({ returned: '2026-03-18' }), today())).toBe(false)
  })

  it('extends from the due date, not from today', () => {
    expect(renewed(loan())).toMatchObject({ due: '2026-03-29', renewals: 1 })
  })

  it('is refused when overdue, returned, blocked or used up', () => {
    expect(renewRefusal(loan(), reader, '2026-03-15')).toBeNull()
    expect(renewRefusal(loan(), reader, '2026-03-16')).toContain('Overdue')
    expect(renewRefusal(loan({ returned: '2026-03-02' }), reader, '2026-03-03')).toContain('already back')
    expect(renewRefusal(loan(), { ...reader, status: 'blocked' }, '2026-03-03')).toContain('blocked')
    expect(renewRefusal(loan({ renewals: MAX_RENEWALS }), reader, '2026-03-03')).toContain('Already renewed')
  })

  it('returns a loan once', () => {
    const once = returned(loan(), '2026-03-10')
    expect(once.returned).toBe('2026-03-10')
    expect(returned(once, '2026-03-20')).toBe(once)
  })
})

it('reads an ISBN with or without hyphens', () => {
  expect(ISBN_PATTERN.test('978-1-4000-0000-0')).toBe(true)
  expect(ISBN_PATTERN.test('9781400000000')).toBe(true)
  expect(ISBN_PATTERN.test('1234567890123')).toBe(false)
})

describe('reader values', () => {
  const others: Reader[] = [reader, { ...reader, id: 'r2', name: 'Other Reader', email: 'other@example.org', card: 'LD-1002' }]
  const input = { name: 'New Reader', email: 'new@example.org', card: 'LD-1003' }

  it('takes good values, and the own values of the reader that is edited', () => {
    expect(readerInputRefusals(null, input, others)).toEqual({})
    expect(readerInputRefusals('r2', { name: 'Other Reader', email: 'OTHER@example.org', card: 'ld-1002 ' }, others)).toEqual({})
  })

  it('refuses a taken email and card, whatever the case, and names who has them', () => {
    expect(readerInputRefusals(null, { ...input, email: ' Other@Example.org', card: 'ld-1002' }, others)).toEqual({
      email: 'Other Reader already has this email',
      card: 'Other Reader already has this card',
    })
  })

  it('refuses empty and unreadable values', () => {
    expect(Object.keys(readerInputRefusals(null, { name: ' ', email: 'a@b', card: '12' }, others))).toEqual(['name', 'email', 'card'])
    expect(CARD_PATTERN.test('LD-123')).toBe(false)
  })

  it('offers the next free card', () => {
    expect(nextCard(others)).toBe('LD-1003')
    expect(nextCard([])).toBe('LD-1001')
  })
})

it('takes a year of printing up to the current one', () => {
  expect(yearRefusal(2026, '2026-03-01')).toBeNull()
  expect(yearRefusal(2027, '2026-03-01')).toBe('From 1450 to 2026')
  expect(yearRefusal(1224, '2026-03-01')).not.toBeNull()
})

it('counts how late a returned book was', () => {
  expect(daysReturnedLate(loan({ returned: '2026-03-20' }))).toBe(5)
  expect(daysReturnedLate(loan({ returned: '2026-03-15' }))).toBe(0)
  expect(daysReturnedLate(loan())).toBe(0)
})

it('knows the first due date, which the rule then accepts', () => {
  for (const borrowed of ['2026-03-10', '2026-03-09', '2026-02-01']) {
    const first = earliestDue(borrowed, '2026-03-10')
    expect(dueDateRefusal(borrowed, first, '2026-03-10')).toBeNull()
    expect(dueDateRefusal(borrowed, addDays(first, -1), '2026-03-10')).not.toBeNull()
  }
})
