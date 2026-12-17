import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { compileWith, TOKENS_IMPORT } from './compile'

const css = readFileSync(new URL('../tokens.css', import.meta.url), 'utf8')
const squash = (s: string) => s.replace(/\s+/g, '')

/** The text of the first `@media` block whose query contains `query`, or '' (brace matching). */
function mediaBlocks(out: string, query: string): string[] {
  const blocks: string[] = []
  let from = 0
  for (;;) {
    const at = out.indexOf(`@media ${query}`, from)
    if (at === -1) return blocks
    const open = out.indexOf('{', at)
    let depth = 0
    let i = open
    for (; i < out.length; i++) {
      if (out[i] === '{') depth++
      if (out[i] === '}' && --depth === 0) break
    }
    blocks.push(out.slice(at, i + 1))
    from = i + 1
  }
}

describe('expressive layer variants', () => {
  it('expressive variant only under data-motion', async () => {
    const out = await compileWith(TOKENS_IMPORT, ['expressive:scale-95'])
    const inside = mediaBlocks(out, '(prefers-reduced-motion: no-preference)').join('\n')
    expect(inside).toContain('[data-motion="expressive"]')
    expect(inside).toContain('scale')
    // The class never appears as a plain rule outside the switch and the media query.
    expect(squash(out.replace(inside, ''))).not.toMatch(/\.expressive\\:scale-95[^{]*\{[^}]*scale/)
  })

  it('expressive variant is inert under reduced motion', async () => {
    const out = await compileWith(TOKENS_IMPORT, ['expressive:scale-95'])
    expect(mediaBlocks(out, '(prefers-reduced-motion: reduce)').join('\n')).not.toContain('expressive')
    expect(mediaBlocks(out, '(prefers-reduced-motion: no-preference)').length).toBeGreaterThan(0)
  })

  it('depth variant only under data-look', async () => {
    const out = await compileWith(TOKENS_IMPORT, ['depth:shadow-soft'])
    expect(out).toContain('[data-look="expressive"]')
    expect(out).toContain('--shadow-soft')
    expect(mediaBlocks(out, '(prefers-reduced-motion: no-preference)')).toEqual([])
  })

  it('preset durations within the anti-goal', () => {
    const block = css.slice(css.indexOf('[data-motion="expressive"] {'))
    const body = block.slice(0, block.indexOf('}'))
    expect(body).toMatch(/--transition-duration-base:\s*240ms;/)
    expect(body).toMatch(/--transition-duration-fast:\s*150ms;/)
    expect(body).toMatch(/--transition-duration-slow:\s*500ms;/)
  })

  it('defines the depth tokens and keyframes', () => {
    for (const name of ['--shadow-soft', '--shadow-lift', '--color-glass', '--color-glass-line', '--radius-card-x', '--animate-pop-in', '--animate-draw', '--animate-count', '--animate-flip'])
      expect(css, name).toContain(`${name}:`)
    for (const frames of ['pop-in', 'draw', 'count', 'flip']) expect(css).toContain(`@keyframes ${frames}`)
  })
})
