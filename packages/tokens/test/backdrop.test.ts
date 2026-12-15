import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const css = readFileSync(new URL('../tokens.css', import.meta.url), 'utf8')

describe('backdrop tokens', () => {
  it('defines --animate-beam and --animate-aurora with their keyframes inside @theme', () => {
    expect(css).toContain('--animate-beam: beam 6s linear infinite;')
    expect(css).toMatch(/@keyframes beam \{[^}]*translate:[^}]*\}[^}]*translate:[^}]*\}\s*\}/)
    expect(css).toContain('--animate-aurora: aurora 18s ease-in-out infinite alternate;')
    expect(css).toMatch(/@keyframes aurora \{[^}]*translate:[^}]*scale:[^}]*\}[^}]*translate:[^}]*scale:[^}]*\}\s*\}/)
  })

  it('animates only translate and scale in those keyframes', () => {
    for (const name of ['beam', 'aurora']) {
      const body = css.match(new RegExp(`@keyframes ${name} \\{(.*)\\}`))![1]!
      expect(body).not.toMatch(/\b(width|height|top|left|margin|background|filter)\s*:/)
    }
  })
})
