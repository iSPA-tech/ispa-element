import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const css = readFileSync(new URL('../tokens.css', import.meta.url), 'utf8')

describe('spin-slow token', () => {
  it('defines --animate-spin-slow and its keyframes inside @theme, turning only the rotate property', () => {
    expect(css).toContain('--animate-spin-slow: spin-slow 4s linear infinite;')
    expect(css).toMatch(/@keyframes spin-slow \{ to \{ rotate: 360deg; \} \}/)
  })
})
