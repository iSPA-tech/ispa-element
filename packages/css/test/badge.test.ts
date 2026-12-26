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
    for (const name of names) expect(css).toMatch(new RegExp(`\\.ispa-badge${name}[ {:),]`))
  })

  it('touches nothing outside the component', () => {
    expect(css).not.toMatch(/\drem\b|@layer|@property|:root|--tw-|--spacing/)
    postcss.parse(css).walkRules((rule) => {
      for (const selector of rule.selectors) expect(selector).toMatch(/^(:where\()?\.ispa-badge/)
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

  it.each(['group-last/x:hidden', 'group-hover:flex', 'peer-checked:flex', 'sm:peer-focus:flex', 'in-[.x]:flex', '[&>svg]:flex'])('refuses %s and names it', async (utility) => {
    await expect(buildRecipeCss(withRoot(`flex ${utility}`))).rejects.toThrow(utility)
  })

  it('lets any class of the page change the look of `none`', () => {
    const rules = postcss.parse(css).nodes.filter((node): node is Rule => node.type === 'rule' && node.selector.includes('--none'))
    expect(rules.map((rule) => rule.toString().replace(/\s+/g, ' '))).toEqual([':where(.ispa-badge--none) { border-color: #0000; }'])
    // The base has no colours either: they would win over a class of the page that loads first.
    expect(Object.keys(declarations(css, '.ispa-badge')).filter((prop) => /color|background/.test(prop))).toEqual([])
  })

  it('refuses a utility that Tailwind does not know', async () => {
    await expect(buildRecipeCss(withRoot('no-such-utility'))).rejects.toThrow('no-such-utility')
  })

  it('brings the keyframes of an animation along under its own name', async () => {
    const out = await buildRecipeCss(withRoot('animate-fade-in'))
    expect(out).toMatch(/@keyframes ispa-fade-in/)
    expect(out).toMatch(/animation: .*ispa-fade-in/)
    expect(out).not.toMatch(/[\s,]fade-in/)
    // Only what the component uses.
    expect(out.match(/@keyframes/g)).toHaveLength(1)
  })

  it.each(['transition-colors', 'animate-spin'])('stops %s for people who asked for less motion', async (utility) => {
    expect(await buildRecipeCss(withRoot(utility))).toMatch(/prefers-reduced-motion: reduce\) \{\s+\.ispa-x \{[^}]*(?:animation|transition)-duration: [^;]*!important/)
  })

  it('keeps a part that has a style only under a condition', async () => {
    const css = await buildRecipeCss({ block: 'ispa-x', root: 'block', parts: { a: { base: 'flex' } }, variants: { look: { on: { parts: { a: 'hover:bg-surface' } }, small: { parts: { a: '@max-[28rem]:hidden' } } } }, defaults: {} })
    expect(css).toMatch(/hover: hover\) \{\s+\.ispa-x__a--on:hover/)
    expect(css).toMatch(/@container[^{]+\{\s+\.ispa-x__a--small/)
  })

  it('writes container queries in px', async () => {
    expect(await buildRecipeCss(withRoot('@max-[28rem]:hidden'))).toMatch(/@container [^{]*448px/)
  })

  it('takes the look of a heading off before the utilities of the part', async () => {
    const out = declarations(await buildRecipeCss({ ...withRoot(''), parts: { title: { base: 'mt-2 font-medium', reset: 'text' } } }), '.ispa-x__title')
    expect(out['letter-spacing']).toBe('inherit')
    expect(out.margin).toBe('8px 0 0')
  })

  it('keeps each layer of a ring and shadow as one value', async () => {
    const out = declarations(await buildRecipeCss(withRoot('ring-2 ring-primary')), '.ispa-x')
    expect(out['box-shadow']).toContain('var(--color-primary)')
    expect(out['box-shadow']).not.toContain('--tw')
  })

  it('writes the ring again where only its colour changes', async () => {
    const out = await buildRecipeCss(withRoot('inset-ring inset-ring-border hover:inset-ring-primary shadow-lg'))
    const hover = out.match(/\.ispa-x:hover \{([^}]*)\}/)?.[1]
    expect(hover).toContain('var(--color-primary)')
    // The other layers of the shadow stay.
    expect(hover).toMatch(/0 10px 15px/)
    expect(declarations(out, '.ispa-x')['box-shadow']).toContain('var(--color-border)')
  })

  it('refuses a value that is split over two classes', async () => {
    const split: Recipe = { ...withRoot('ring-2'), variants: { tone: { hot: 'ring-danger' } }, defaults: { tone: 'hot' } }
    await expect(buildRecipeCss(split)).rejects.toThrow('--tw-ring-color')
    // Two parts are two elements, so nothing is split.
    await buildRecipeCss({ ...withRoot('ring-2'), parts: { a: { base: 'ring-danger' } } })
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
