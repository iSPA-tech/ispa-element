import path from 'node:path'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { describe, expect, it } from 'vitest'
import { extractClasses } from '../scripts/classes-plugin.ts'

describe('extractClasses', () => {
  it('classes include script and bound classes', () => {
    const out = extractClasses(path.resolve(import.meta.dirname, 'fixtures'))
    expect(out).toContain('gap-2') // static class attribute
    expect(out).toContain('bg-emerald-600') // class map in a script object
    expect(out).toContain('bg-rose-700')
    expect(out).toContain('font-bold') // :class array binding
    expect(out).toContain('opacity-50')
    expect(out).toEqual([...new Set(out)].sort())
  })

  it('is empty for an empty folder', () => {
    expect(extractClasses(mkdtempSync(path.join(tmpdir(), 'ispa-classes-')))).toEqual([])
  })
})
