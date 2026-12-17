import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { contrastRatio, parseHex, passesAA } from '../src/color.ts'

type Fixture = { parse: Array<{ input: string; hex: string | null }>; contrast: Array<{ a: string; b: string; ratio: number; aa: boolean; aaLarge: boolean }> }
const fixture: Fixture = JSON.parse(readFileSync(path.resolve(import.meta.dirname, '../../contracts/fixtures/color-input.json'), 'utf8'))

describe('the shared fixture', () => {
  it.each(fixture.parse.map((c) => [JSON.stringify(c.input), c] as const))('parseHex(%s)', (_name, c) => {
    expect(parseHex(c.input)).toBe(c.hex)
  })
  it.each(fixture.contrast.map((c) => [`${c.a} on ${c.b}`, c] as const))('contrast of %s', (_name, c) => {
    const ratio = contrastRatio(c.a, c.b)
    expect(ratio).toBe(c.ratio)
    expect(passesAA(ratio)).toBe(c.aa)
    expect(passesAA(ratio, true)).toBe(c.aaLarge)
  })
})

describe('passesAA', () => {
  it('uses 4.5 for normal text and 3 for large text, edges included', () => {
    expect(passesAA(4.5)).toBe(true)
    expect(passesAA(4.49)).toBe(false)
    expect(passesAA(3, true)).toBe(true)
    expect(passesAA(2.99, true)).toBe(false)
  })
})
