import { readFileSync } from 'node:fs'
import { badgeRecipe, type Recipe } from '@ispa-tech/element-core'
import postcss, { type Rule } from 'postcss'
import { beforeAll, describe, expect, it } from 'vitest'
import { buildRecipeCss, buildTokensCss } from '../src/build-recipe.ts'

let css = ''
let tokens = ''
beforeAll(async () => {
  ;[css, tokens] = await Promise.all([buildRecipeCss(badgeRecipe), buildTokensCss()])
}, 30_000)

/** The declarations of every rule with exactly this selector. */
function declarations(source: string, selector: string): Record<string, string> {
  const found: Record<string, string> = {}
  postcss.parse(source).walkRules((rule: Rule) => {
    if (rule.selector === selector) rule.walkDecls((d) => void (found[d.prop] = d.value))
  })
  return found
}
const withRoot = (root: string): Recipe => ({ block: 'ispa-x', root, parts: {}, variants: {}, defaults: {} })

describe('buildRecipeCss', () => {
  it('compiles the utilities to BEM rules with sizes in px', () => {
    expect(declarations(css, '.ispa-badge__remove').margin).toBe('0 0 0 2px')
    expect(declarations(css, '.ispa-badge--lg')).toMatchObject({ 'padding-inline': '16px', 'font-size': '16px', 'line-height': '1.5' })
    expect(declarations(css, '.ispa-badge--primary')['background-color']).toBe('var(--color-primary-soft)')
    expect(css).toContain('.ispa-badge__remove:hover')
  })

  it('has a rule for every variant value, flag and part of the recipe', () => {
    const names = [
      ...Object.values(badgeRecipe.variants).flatMap((values) => Object.keys(values).map((value) => `--${value}`)),
      ...Object.keys(badgeRecipe.flags ?? {}).map((flag) => `--${flag}`),
      ...Object.keys(badgeRecipe.parts).map((part) => `__${part}`),
    ]
    for (const name of names) expect(css).toMatch(new RegExp(`\\.ispa-badge${name}[ {:]`))
  })

  it('touches nothing outside the component', () => {
    expect(css).not.toMatch(/\drem\b|@layer|@property|:root|--tw-|--spacing/)
    postcss.parse(css).walkRules((rule) => {
      for (const selector of rule.selectors) expect(selector).toMatch(/^\.ispa-badge/)
    })
  })

  it('uses only variables that tokens.css defines', () => {
    const used = [...css.matchAll(/var\((--[\w-]+)/g)].map((m) => m[1]!)
    expect(used.length).toBeGreaterThan(0)
    for (const name of used) expect(tokens).toContain(`${name}:`)
  })

  it('gives the same bytes each time', async () => {
    expect(await buildRecipeCss(badgeRecipe)).toBe(css)
  })

  it.each(['group-last/x:hidden', 'group-hover:flex', 'peer-checked:flex', 'sm:peer-focus:flex', 'w-[13px]', '[&>svg]:flex'])('refuses %s and names it', async (utility) => {
    await expect(buildRecipeCss(withRoot(`flex ${utility}`))).rejects.toThrow(utility)
  })

  it('refuses a utility that Tailwind does not know', async () => {
    await expect(buildRecipeCss(withRoot('no-such-utility'))).rejects.toThrow('no-such-utility')
  })

  it('refuses an animation, whose keyframes would be lost', async () => {
    await expect(buildRecipeCss(withRoot('animate-spin'))).rejects.toThrow('animations')
  })

  it('refuses a transition without a rule for reduced motion', async () => {
    await expect(buildRecipeCss(withRoot('transition-colors'))).rejects.toThrow('motion-reduce:transition-none')
  })

  it('keeps each layer of a ring and shadow as one value', async () => {
    const out = declarations(await buildRecipeCss(withRoot('ring-2 ring-primary')), '.ispa-x')
    expect(out['box-shadow']).toContain('var(--color-primary)')
    expect(out['box-shadow']).not.toContain('--tw')
  })

  it('refuses a value that is split over two classes', async () => {
    const split: Recipe = { ...withRoot('ring-2'), variants: { tone: { hot: 'ring-danger' } }, defaults: { tone: 'hot' } }
    await expect(buildRecipeCss(split)).rejects.toThrow('--tw-ring-color')
  })
})

describe('buildTokensCss', () => {
  it('holds the light, dark and motion values and nothing else', () => {
    expect(tokens).toMatch(/--color-primary: /)
    expect(tokens).toMatch(/\.dark/)
    expect(tokens).toMatch(/data-motion/)
    expect(tokens).not.toMatch(/--tw-|@layer|@property/)
  })

  it('has selectors without specificity, in the order light, motion, dark', () => {
    const selectors: string[] = []
    postcss.parse(tokens).walkRules((rule) => void selectors.push(rule.selector))
    expect(selectors.every((selector) => /^:where\(.*\)$/s.test(selector))).toBe(true)
    expect(selectors[0]).toBe(':where(:root)')
    expect(selectors.at(-1)).toContain('.dark')
  })

  it('defines every variable it reads', () => {
    for (const [, name] of tokens.matchAll(/var\((--[\w-]+)\)/g)) expect(tokens).toContain(`${name}:`)
  })
})
