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
    expect(expressive).toMatch(/--transition-duration-base:\s*240ms/)
  })

  it('does not declare a dark custom variant', async () => {
    // The expressive:/depth: variants are the only ones declared; `dark` stays the consumer's.
    expect(tokensSource).not.toMatch(/@custom-variant\s+dark\b/)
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
  it('does not redefine Tailwind default theme names', () => {
    // A site that imports the tokens must keep its own look: no name of Tailwind's default theme may be set here.
    // An overlap needs an entry in this list, with the reason. The list is expected to stay empty.
    const ALLOWED: Record<string, string> = {}
    const names = (css: string) => new Set([...css.matchAll(/^\s*(--[\w-]+)\s*:/gm)].map((m) => m[1]!))
    const tailwind = names(readFileSync(new URL('../node_modules/tailwindcss/theme.css', import.meta.url), 'utf8'))
    expect(tailwind.size).toBeGreaterThan(300)
    for (const file of ['../tokens.css', '../system-dark.css', '../dark-variant.css']) {
      const overlap = [...names(readFileSync(new URL(file, import.meta.url), 'utf8'))].filter((name) => tailwind.has(name) && !(name in ALLOWED))
      expect(overlap, `${file} sets names that belong to Tailwind`).toEqual([])
    }
  })

  it('admin.css is the one file that sets Tailwind names, for the admin look', async () => {
    const admin = readFileSync(new URL('../admin.css', import.meta.url), 'utf8')
    for (const name of ['--font-sans', '--font-mono', '--shadow-xs', '--shadow-md', '--shadow-lg', '--color-neutral-50', '--color-neutral-950']) expect(admin).toContain(`${name}:`)
    // With it, `neutral-*` is the slate ladder again and equals the package's own `base-*` ladder.
    const out = squash(await compileWith('@import "./tokens.css";\n@import "./admin.css";\n@tailwind utilities;\n', ['bg-neutral-900', 'bg-base-900', 'shadow-md', 'font-sans']))
    const value = (name: string) => out.match(new RegExp(`${name}:([^;}]+)`))![1]
    expect(value('--color-neutral-900')).toBe(value('--color-base-900'))
    expect(value('--color-base-900')).toBe('#0f172a')
    expect(out).toContain('--font-sans:system-ui')
    // Without it, the tokens leave `neutral-*` alone: the name is whatever the site's Tailwind theme says.
    const plain = squash(await compileWith(TOKENS_IMPORT, ['bg-neutral-900', 'bg-base-900']))
    expect(plain).not.toContain('--color-neutral-900:')
    expect(plain).toContain('.bg-base-900{')
  })
})

describe('reduced motion', () => {
  it('runs an endless animation of the page once, not thousands of times a frame', () => {
    expect(tokensSource).toMatch(/prefers-reduced-motion: reduce[^}]*animation-iteration-count: 1 !important/)
  })
})

describe('the rules for the whole page', () => {
  it('leave a part of the page alone that says so, and weigh no more for that', () => {
    const page = tokensSource.slice(tokensSource.indexOf('@layer base {'))
    const off = '[data-ispa-page-styles="off"], [data-ispa-page-styles="off"] *'
    expect(page).toContain(`:focus-visible:not(:where(${off})) {`)
    expect(page.match(/:where\(:not\(\[data-ispa-page-styles="off"\]/g)).toHaveLength(3)
  })
})
