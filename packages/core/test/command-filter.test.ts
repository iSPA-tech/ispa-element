import { describe, expect, it } from 'vitest'
import { filterCommands, foldText, matchesHotkey } from '../src/index.ts'

const key = (init: KeyboardEventInit) => new KeyboardEvent('keydown', init)

describe('foldText', () => {
  it('folds Vietnamese diacritics and đ', () => {
    expect(foldText('Đào tạo')).toBe('dao tao')
    expect(foldText('  Đà Nẵng ')).toBe('da nang')
    expect(foldText('ĐƯỜNG')).toBe('duong')
  })
})

describe('filterCommands', () => {
  const items = [
    { id: 'a', label: 'Open settings' },
    { id: 'b', label: 'Reset settings' },
    { id: 'c', label: 'Settings' },
    { id: 'd', label: 'Billing', keywords: ['invoice', 'payment'] },
    { id: 'e', label: 'Đào tạo nhân viên' },
  ]

  it('empty query returns all in order', () => {
    expect(filterCommands(items, '').map((i) => i.id)).toEqual(['a', 'b', 'c', 'd', 'e'])
    expect(filterCommands(items, '   ').map((i) => i.id)).toEqual(['a', 'b', 'c', 'd', 'e'])
  })

  it('prefix ranks above word start above substring, stable inside a rank', () => {
    expect(filterCommands(items, 'set').map((i) => i.id)).toEqual(['c', 'a', 'b'])
    expect(filterCommands([{ label: 'Preset' }, { label: 'Set up' }], 'set').map((i) => i.label)).toEqual(['Set up', 'Preset'])
  })

  it('all tokens must match', () => {
    expect(filterCommands(items, 'open set').map((i) => i.id)).toEqual(['a'])
    expect(filterCommands(items, 'open billing')).toEqual([])
  })

  it('keywords match, after label matches', () => {
    expect(filterCommands(items, 'invoice').map((i) => i.id)).toEqual(['d'])
  })

  it('matches without diacritics', () => {
    expect(filterCommands(items, 'dao').map((i) => i.id)).toEqual(['e'])
    expect(filterCommands(items, 'nhan vien').map((i) => i.id)).toEqual(['e'])
  })

  it('never mutates the list', () => {
    const copy = [...items]
    filterCommands(items, 'set')
    expect(items).toEqual(copy)
  })
})

describe('matchesHotkey', () => {
  it('mod accepts ctrl or meta', () => {
    expect(matchesHotkey(key({ key: 'k', ctrlKey: true }), 'mod+k')).toBe(true)
    expect(matchesHotkey(key({ key: 'K', metaKey: true }), 'mod+k')).toBe(true)
    expect(matchesHotkey(key({ key: 'k' }), 'mod+k')).toBe(false)
    expect(matchesHotkey(key({ key: 'k', ctrlKey: true, shiftKey: true }), 'mod+k')).toBe(false)
  })
  it('a bare key and an empty hotkey', () => {
    expect(matchesHotkey(key({ key: '/' }), '/')).toBe(true)
    expect(matchesHotkey(key({ key: '/', ctrlKey: true }), '/')).toBe(false)
    expect(matchesHotkey(key({ key: 'k', ctrlKey: true }), '')).toBe(false)
  })
})
