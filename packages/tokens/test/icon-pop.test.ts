import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const css = readFileSync(new URL('../tokens.css', import.meta.url), 'utf8')

describe('icon-pop token', () => {
  it('defines --animate-icon-pop and its keyframes inside @theme, scaling from .6 with scale and opacity only', () => {
    expect(css).toContain('--animate-icon-pop: icon-pop 150ms var(--ease-spring) both;')
    expect(css).toMatch(/@keyframes icon-pop \{ from \{ opacity: 0; scale: \.6; \} to \{ opacity: 1; scale: 1; \} \}/)
  })
})
