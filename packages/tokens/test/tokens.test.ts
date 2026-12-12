import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { compileWith, TOKENS_IMPORT } from './compile'

const squash = (s: string) => s.replace(/\s+/g, '')
const systemDark = readFileSync(new URL('../system-dark.css', import.meta.url), 'utf8')
const declarations = (block: string) =>
  Object.fromEntries([...block.matchAll(/([\w-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2]!.trim()]))
const tokensSource = readFileSync(new URL('../tokens.css', import.meta.url), 'utf8')

describe('tokens.css', () => {
  it('generates semantic utilities', async () => {
    const out = await compileWith(TOKENS_IMPORT, ['bg-surface', 'text-ink-muted', 'border-border-strong', 'bg-primary-soft', 'text-on-primary'])
    expect(out).toContain('.bg-surface')
    expect(squash(out)).toContain('.bg-surface{')
    expect(out).toContain('var(--color-surface)')
    expect(out).toContain('var(--color-ink-muted)')
  })

  it('generates motion utilities', async () => {
    const out = squash(await compileWith(TOKENS_IMPORT, ['duration-base', 'duration-slowest', 'ease-spring', 'ease-selection', 'animate-wiggle']))
    expect(out).toContain('transition-duration:var(--transition-duration-base)')
    expect(out).toContain('--tw-ease:var(--ease-spring)')
    expect(out).toContain('@keyframeswiggle')
  })

  it('root carries calm durations', async () => {
    const out = await compileWith(TOKENS_IMPORT, [])
    const root = out.match(/:root[^{]*\{([\s\S]*?)\n\s*\}/)![1]!
    expect(root).toMatch(/--transition-duration-base:\s*200ms/)
    const expressive = out.match(/\[data-motion="expressive"\]\s*\{([\s\S]*?)\}/)![1]!
    expect(expressive).toMatch(/--transition-duration-base:\s*320ms/)
  })

  it('does not declare a dark custom variant', async () => {
    expect(tokensSource).not.toContain('@custom-variant')
    const out = await compileWith('@custom-variant dark (&:where(.dark, .dark *));\n' + TOKENS_IMPORT, ['dark:bg-surface'])
    // The consumer's own variant wins: the utility selector uses only `.dark`, never the attribute or OS forms.
    const rule = out.match(/\.dark\\:bg-surface[^{]*/)![0]
    expect(squash(rule)).toBe('.dark\\:bg-surface:where(.dark,.dark*)')
  })

  it('default tokens ignore OS scheme', async () => {
    const out = await compileWith(TOKENS_IMPORT, [])
    expect(out).toContain('.dark')
    expect(out).toContain('[data-theme="dark"]')
    expect(out).not.toContain('prefers-color-scheme')
  })

  it('system-dark follows OS unless light is chosen', () => {
    expect(systemDark).toMatch(/@media \(prefers-color-scheme: dark\)/)
    expect(systemDark).toContain(':root:not(.light):not([data-theme="light"])')
  })

  it('system-dark values equal the .dark values', () => {
    const fromTokens = declarations(tokensSource.match(/\.dark,\n\[data-theme="dark"\] \{([\s\S]*?)\n\}/)![1]!)
    const fromSystem = declarations(systemDark.match(/:not\(\[data-theme="light"\]\) \{([\s\S]*?)\n  \}/)![1]!)
    expect(Object.keys(fromTokens).length).toBeGreaterThan(10)
    expect(fromSystem).toEqual(fromTokens)
  })
})
