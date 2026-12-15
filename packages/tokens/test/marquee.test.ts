import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const css = readFileSync(new URL('../tokens.css', import.meta.url), 'utf8')

describe('marquee token', () => {
  it('defines --animate-marquee and its keyframes inside @theme', () => {
    expect(css).toContain('--animate-marquee: marquee var(--marquee-duration, 40s) linear infinite;')
    expect(css).toMatch(/@keyframes marquee \{ to \{ translate: -50% 0; \} \}/)
  })
})
