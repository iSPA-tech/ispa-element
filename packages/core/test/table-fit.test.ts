import { describe, expect, it } from 'vitest'
import { tableLabel, tableStack, tableTracks, widestFold } from '../src/index.ts'

describe('a table that fits its box', () => {
  it('reads the size: `true` and an empty attribute are sm, an unknown one is none', () => {
    expect([true, '', 'lg', 'huge', false, undefined].map(tableStack)).toEqual(['sm', 'sm', 'lg', undefined, undefined, undefined])
    expect([widestFold([{ fold: 'md' }, { fold: 'xl' }, {}]), widestFold([{}, { fold: 'sm' }])]).toEqual(['xl', undefined])
  })
  it('names a value by its label, else by a title that is text', () => {
    expect([{ title: 'A' }, { title: 'A', label: 'B' }, { title: 'A', label: false }, { title: () => 'A' }, {}].map(tableLabel)).toEqual(['A', 'B', undefined, undefined, undefined])
  })
  it('gives a track to the columns that stay below each size', () => {
    expect(tableTracks([{}, { width: 90, fold: 'md' }, { width: '20%', fold: 'lg' }, { width: 80, ellipsis: true }], ['32px'])).toEqual({
      '--ispa-table-md': '32px minmax(min-content, auto) minmax(0, 80px)',
      '--ispa-table-lg': '32px minmax(min-content, auto) minmax(min-content, 90px) minmax(0, 80px)',
      '--ispa-table-xl': '32px minmax(min-content, auto) minmax(min-content, 90px) minmax(min-content, 20%) minmax(0, 80px)',
    })
    // Without a column to take the rest, all of them share it.
    expect(tableTracks([{ width: 90 }, { width: 80 }])['--ispa-table-md']).toBe('minmax(min-content, auto) minmax(min-content, auto)')
  })
})
