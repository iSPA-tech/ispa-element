import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { createAntdTheme } from '../src/antd-theme.ts'
import current from './fixtures/antd-theme.current.json' with { type: 'json' }

// The token values come from the tokens package itself, so this test also fails when a token the admin theme
// depends on changes value.
const source = readFileSync(path.resolve(import.meta.dirname, '../../tokens/tokens.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
const declarations = (block: string) =>
  Object.fromEntries([...block.matchAll(/(--[\w-]+)\s*:\s*([^;{}]+);/g)].map((m) => [m[1]!, m[2]!.trim()]))
// The admin imports admin.css after the tokens: its primitives (the font stack the theme reads) are part of the
// admin's values.
const adminSource = readFileSync(path.resolve(import.meta.dirname, '../../tokens/admin.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
const LIGHT = {
  ...declarations(source.slice(source.indexOf('@theme static'), source.indexOf('[data-motion="expressive"]'))),
  ...declarations(adminSource.slice(adminSource.indexOf('@theme static'), adminSource.indexOf('.dark,'))),
}
const DARK = declarations(source.match(/\[data-theme="dark"\]\s*\{([\s\S]*?)\}/)![1]!)

/** A root that reports the tokens the way a browser does: every `var()` already substituted. */
function rootWith(tokens: Record<string, string>, className = '') {
  const resolve = (value: string): string => value.replace(/var\((--[\w-]+)\)/g, (_, name: string) => resolve(tokens[name] ?? ''))
  const root = document.createElement('div')
  root.className = className
  for (const [name, value] of Object.entries(tokens)) root.style.setProperty(name, resolve(value))
  return root
}

describe('createAntdTheme', () => {
  it('matches current admin theme', () => {
    expect(createAntdTheme(rootWith(LIGHT)).light).toEqual(current.antdTheme)

    const dark = createAntdTheme(rootWith({ ...LIGHT, ...DARK }, 'dark'))
    expect(dark.darkTokens).toEqual(current.antdDarkTokens)
    expect(dark.darkComponents).toEqual(current.antdDarkComponents)
  })

  it('follows a token the application overrides', () => {
    const theme = createAntdTheme(rootWith({ ...LIGHT, '--color-brand-700': '#123456', '--color-success-soft': 'rgb(1 2 3 / 50%)' }))
    expect(theme.light.token.colorPrimary).toBe('#123456')
    expect(theme.light.token.colorLink).toBe('#123456')
    // The slash form is rewritten to the comma form.
    expect(theme.light.token.colorSuccessBg).toBe('rgba(1, 2, 3, 50%)')
  })

  it('reads the document root by default', () => {
    const root = document.documentElement
    for (const [name, value] of Object.entries(LIGHT)) if (!value.includes('var(')) root.style.setProperty(name, value)
    for (const name of ['--color-primary-ink', '--color-ink', '--color-border-strong', '--color-bg', '--color-surface', '--color-surface-hover', '--color-border'])
      root.style.setProperty(name, '#000000')
    expect(createAntdTheme().light.token.colorTextBase).toBe('#000000')
    root.removeAttribute('style')
  })

  it('names the token that is missing', () => {
    expect(() => createAntdTheme(document.createElement('div'))).toThrow(/--color-brand-700.*@ispa-tech\/element-tokens/)
  })
})
