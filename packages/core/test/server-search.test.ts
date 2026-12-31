import { describe, expect, it } from 'vitest'
import { isOldAnswer } from '../src/server-search.ts'

describe('isOldAnswer', () => {
  it('compares the text of the answer, without the spaces around it', () => {
    expect(isOldAnswer({ optionsFor: 'a', typed: 'b', asked: 'b' })).toBe(true)
    expect(isOldAnswer({ optionsFor: 'b', typed: 'b ', asked: 'b ' })).toBe(false)
    // Emptied by the person: that is a search too.
    expect(isOldAnswer({ optionsFor: 'b', typed: '', asked: '' })).toBe(true)
  })

  it('takes an answer that a server gave back with its marks put together', () => {
    const typed = 'Đặng Thị'.normalize('NFD')
    expect(isOldAnswer({ optionsFor: 'Đặng Thị', typed, asked: typed })).toBe(false)
  })

  it('takes the last search and the full list when the field emptied itself', () => {
    expect(isOldAnswer({ optionsFor: 'b', typed: '', asked: 'b' })).toBe(false)
    expect(isOldAnswer({ optionsFor: '', typed: '', asked: 'b' })).toBe(false)
    expect(isOldAnswer({ optionsFor: 'a', typed: '', asked: 'b' })).toBe(true)
  })

  it('goes by the text alone when it is given', () => {
    expect(isOldAnswer({ optionsFor: 'b', typed: 'b', asked: 'b', loading: true, before: [1], now: [1] })).toBe(false)
  })

  it('without it, the options are old while the page loads and they are the same', () => {
    const search = { typed: 'b', asked: 'b', before: [1, 2] }
    expect(isOldAnswer({ ...search, loading: true, now: [1, 2] })).toBe(true)
    expect(isOldAnswer({ ...search, loading: false, now: [1, 2] })).toBe(false)
    // More rows of the same search, or an answer that is there before `loading` ends.
    expect(isOldAnswer({ ...search, loading: true, now: [1, 2, 3] })).toBe(false)
    expect(isOldAnswer({ ...search, loading: true, now: [3, 4] })).toBe(false)
    // Nothing was typed yet: a first load, or a reload.
    expect(isOldAnswer({ ...search, before: null, loading: true, now: [1, 2] })).toBe(false)
  })
})
