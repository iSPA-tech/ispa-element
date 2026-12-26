import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { checkboxRecipe } from '../../core/src/recipes/checkbox'
import { compileWith } from './compile'

// A consumer may write `@import 'tailwindcss' important`. Every utility is then !important and beats a CSS animation,
// so a resting value set by a utility on the animated element is never animated away: the tick stayed invisible.
const IMPORTANT = '@import "./tokens.css";\n@import "tailwindcss/utilities.css" important;\n'
const blade = readFileSync(new URL('../../blade/resources/views/components/checkbox.blade.php', import.meta.url), 'utf8')

const tickClasses = {
  core: checkboxRecipe.parts!['tick-path']!.base!,
  blade: blade.match(/data-part="tick">\s*<path class="([^"]*)"/)![1]!,
}

describe('checkbox tick under Tailwind important mode', () => {
  it.each(Object.entries(tickClasses))('%s: the draw animation can move the tick', async (_, classes) => {
    const out = await compileWith(IMPORTANT, classes.split(' '))
    expect(out).toContain('animation: var(--animate-draw) !important')
    expect(out).not.toMatch(/stroke-dashoffset:[^;{}]*!important/)
    expect(out).toMatch(/@keyframes draw\s*\{\s*from\s*\{\s*stroke-dashoffset:\s*12;/)
  })
})
