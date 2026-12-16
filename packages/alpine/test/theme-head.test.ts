import { readFileSync } from 'node:fs'
import path from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { resolveTheme, type ThemeChoice } from '@ispa-tech/element-core'

// The inline script of `<x-ispa::theme-head />` runs before the stylesheet; it must give the theme that `resolveTheme`
// gives for the same stored choice and OS setting, or a visitor sees a flash.
const view = readFileSync(path.resolve(import.meta.dirname, '../../blade/resources/views/components/theme-head.blade.php'), 'utf8')
const script = /<script[^>]*>([\s\S]*)<\/script>/.exec(view)![1]!

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  localStorage.clear()
  document.documentElement.removeAttribute('data-theme')
})

const media = (dark: boolean) => vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('dark') && dark, media: q }))

describe('theme-head script', () => {
  const cases: Array<[string | null, boolean]> = [
    [null, false], [null, true], ['light', false], ['light', true], ['dark', false], ['dark', true], ['system', true], ['purple', true],
  ]
  it.each(cases)('stored %s with a dark OS %s gives the same theme as the core', (stored, os) => {
    media(os)
    if (stored !== null) localStorage.setItem('ispa.theme', stored)
    new Function(script)()
    const choice: ThemeChoice = stored === 'light' || stored === 'dark' ? stored : 'system'
    expect(document.documentElement.dataset.theme).toBe(resolveTheme(choice))
  })

  it('blocked storage still follows the OS', () => {
    media(true)
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    new Function(script)()
    expect(document.documentElement.dataset.theme).toBe('dark')
  })
})
