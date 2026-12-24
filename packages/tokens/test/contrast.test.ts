import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { contrast } from './contrast'

const css = readFileSync(new URL('../tokens.css', import.meta.url), 'utf8')

function declarations(block: string): Record<string, string> {
  const out: Record<string, string> = {}
  for (const m of block.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) out[m[1]!] = m[2]!.trim()
  return out
}

function blockAfter(marker: string): string {
  const start = css.indexOf(marker)
  const open = css.indexOf('{', start)
  let depth = 0
  for (let i = open; i < css.length; i++) {
    if (css[i] === '{') depth++
    if (css[i] === '}' && --depth === 0) return css.slice(open + 1, i)
  }
  throw new Error(`Unclosed block: ${marker}`)
}

const light = declarations(blockAfter('@theme static'))
const darkOverrides = declarations(blockAfter('.dark,\n[data-theme="dark"]'))
const themes = { light, dark: { ...light, ...darkOverrides } } as const

function resolve(tokens: Record<string, string>, name: string): string {
  let value: string | undefined = tokens[name]
  if (value === undefined) throw new Error(`Missing token ${name}`)
  for (let i = 0; i < 10; i++) {
    const m: RegExpMatchArray | null = value.match(/^var\((--[\w-]+)\)$/)
    if (!m) return value
    value = tokens[m[1]!]
    if (value === undefined) throw new Error(`Unresolved var in ${name}`)
  }
  throw new Error(`var() chain too deep for ${name}`)
}

/*
 * Pairs that miss their floor with the admin's current values (copied unchanged). They run as `it.fails`, so the
 * suite stays green now and turns red the day someone fixes the colour (then delete the entry). Owner decides.
 * Fixed since: dark danger-ink on danger-soft over surface (#f87171 at 4.34:1 became #f98080 at 4.8:1, spec 9.2).
 * The border-strong pairs stay: those borders are decorative.
 *  - light ink-faint on surface-sunken: 4.34:1 (floor 4.5)
 *  - light border-strong on surface: 1.48:1 (floor 3)
 *  - dark  border-strong on surface: 1.93:1 (floor 3)
 */
const KNOWN_FAILING = new Set([
  'light:ink-faint on surface-sunken',
  'light:border-strong on surface',
  'dark:border-strong on surface',
])

const STATUSES = ['success', 'warning', 'danger', 'info'] as const

for (const [theme, tokens] of Object.entries(themes)) {
  const c = (name: string) => resolve(tokens, `--color-${name}`)
  const check = (label: string, floor: number, fg: string, bg: string, parent?: string) => {
    const run = KNOWN_FAILING.has(`${theme}:${label}`) ? it.fails : it
    run(`${label} is at least ${floor}`, () => {
      expect(contrast(c(fg), c(bg), parent ? c(parent) : undefined)).toBeGreaterThanOrEqual(floor)
    })
  }

  describe(`contrast (${theme})`, () => {
    for (const fg of ['ink', 'ink-muted', 'ink-faint']) {
      for (const bg of ['surface', 'bg', 'surface-sunken']) check(`${fg} on ${bg}`, 4.5, fg, bg)
    }
    check('ink-muted on avatar', 4.5, 'ink-muted', 'avatar')
    check('primary-ink on surface', 4.5, 'primary-ink', 'surface')
    check('on-primary on primary', 4.5, 'on-primary', 'primary')
    for (const st of STATUSES) check(`${st}-ink on ${st}-soft over surface`, 4.5, `${st}-ink`, `${st}-soft`, 'surface')
    check('focus on surface', 3, 'focus', 'surface')
    check('border-strong on surface', 3, 'border-strong', 'surface')
  })
}

// In dark mode the avatar had the colour of the page, so the disc behind the initials was not there.
describe('avatar (dark)', () => {
  for (const bg of ['bg', 'surface', 'surface-hover']) {
    it(`stands out from ${bg}`, () => {
      expect(contrast(resolve(themes.dark, '--color-avatar'), resolve(themes.dark, `--color-${bg}`))).toBeGreaterThan(1.3)
    })
  }
})
