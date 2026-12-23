import { describe, expect, it } from 'vitest'
import cases from '../../contracts/fixtures/safe-values.json' with { type: 'json' }
import { cssColor, safeHref } from '../src/index.ts'

describe('safe values', () => {
  it.each(cases.href.kept)('keeps the address %j', (value) => expect(safeHref(value)).toBe(value.trim()))
  it.each(cases.href.dropped)('drops the address %j', (value) => expect(safeHref(value)).toBeUndefined())
  it.each(cases.color.kept)('keeps the colour %j', (value) => expect(cssColor(value)).toBe(value.trim()))
  it.each(cases.color.dropped)('drops the colour %j', (value) => expect(cssColor(value)).toBeUndefined())
  it('drops what is not text', () => expect([safeHref(null), safeHref(1), cssColor({}), cssColor(undefined)]).toEqual([undefined, undefined, undefined, undefined]))
})
