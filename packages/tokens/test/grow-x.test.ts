import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const css = readFileSync(new URL('../tokens.css', import.meta.url), 'utf8')

describe('grow-x token', () => {
  it('defines --animate-grow-x and its keyframes inside @theme', () => {
    expect(css).toContain('--animate-grow-x: grow-x var(--transition-duration-slower) var(--ease-smooth) both;')
    expect(css).toMatch(/@keyframes grow-x \{ from \{ scale: 0 1; \} to \{ scale: 1 1; \} \}/)
  })
})
