import { buttonRecipe, inputRecipe } from '@ispa-tech/element-core'
import postcss, { type AtRule, type Rule } from 'postcss'
import { beforeAll, describe, expect, it } from 'vitest'
import { buildRecipeCss } from '../src/build-recipe.ts'

let button: Rule[]
let input: Rule[]
let source = ''
beforeAll(async () => {
  const rules = async (css: Promise<string>) => {
    const found: Rule[] = []
    postcss.parse((source = await css)).walkRules((rule) => void found.push(rule))
    return found
  }
  input = await rules(buildRecipeCss(inputRecipe))
  button = await rules(buildRecipeCss(buttonRecipe))
}, 30_000)

const find = (rules: Rule[], text: string) => rules.filter((rule) => rule.selector.includes(text))
const values = (rules: Rule[], prop: string) => rules.flatMap((rule) => rule.nodes.flatMap((node) => (node.type === 'decl' && node.prop === prop ? [node.value] : [])))

describe('a block that is a native element', () => {
  it('takes the look of the browser and of a host theme off, and shows the focus', () => {
    const [block] = button.filter((rule) => rule.selector === '.ispa-button')
    expect(values([block!], 'appearance')).toEqual(['none'])
    expect(values([block!], 'text-transform')).toEqual(['inherit'])
    expect(values(button.filter((rule) => rule.selector === '.ispa-button:focus-visible'), 'outline')).toEqual(['2px solid var(--color-focus)'])
  })

  it('is a circle with an icon alone: the class comes after the padding of every size', () => {
    const at = (text: string) => source.indexOf(text)
    const [only] = button.filter((rule) => rule.selector === '.ispa-button--icon-only')
    expect(values([only!], 'aspect-ratio')).toEqual(['1'])
    expect(values([only!], 'padding-inline')).toEqual([expect.stringMatching(/^(0|calc\(.*\* 0\))$/)])
    for (const size of Object.keys(buttonRecipe.variants.size!)) expect(at('.ispa-button--icon-only')).toBeGreaterThan(at(`.ispa-button--${size}`))
  })

  it('leaves the margin around it to the page: its own rule is in the layer of the reset', () => {
    const margins = button.filter((rule) => rule.selector === '.ispa-button' && values([rule], 'margin').length)
    expect(margins).toHaveLength(1)
    expect((margins[0]!.parent as AtRule).params).toBe('base.ispa')
    // A part has no page around it.
    expect(values(input.filter((rule) => rule.selector === '.ispa-input__input'), 'margin')).toEqual(['0'])
  })
})

describe('states', () => {
  it('come after every look, so that they win over it and over its hover', () => {
    const at = (text: string) => source.indexOf(text)
    const lastHover = Math.max(...button.filter((rule) => rule.selector.includes(':hover')).map((rule) => rule.source!.start!.offset))
    expect(at('[aria-busy="true"]')).toBeGreaterThan(lastHover)
    expect(at(':disabled')).toBeGreaterThan(lastHover)
  })

  it('have the look of the button they are on, from the attribute alone', () => {
    const off = (look: string, state: string) => values(find(button, `.ispa-button--${look}:`).concat(find(button, `.ispa-button--${look}[`)).filter((rule) => rule.selector.includes(state) && !rule.selector.includes(':hover')), 'background-color')
    // A disabled filled button has the one grey look; a busy one keeps its colour.
    expect(off('primary', ':disabled')).toEqual(['var(--color-surface)'])
    expect(off('primary', '[aria-busy="true"]').at(-1)).toBe('var(--color-primary)')
  })

  it('can be on a part', () => {
    const rules = find(input, '[aria-invalid="true"]')
    expect(rules[0]!.selector.replaceAll(' ', '')).toBe('.ispa-input__field:has(>[aria-invalid="true"])')
    expect(values(rules, 'box-shadow').join()).toContain('var(--color-danger)')
  })
})
