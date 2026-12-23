import { timelineItemRecipe, timelineRecipe } from '@ispa-tech/element-core'
import postcss from 'postcss'
import { beforeAll, expect, it } from 'vitest'
import { buildRecipeCss } from '../src/build-recipe.ts'

let css = ''
beforeAll(async () => void (css = await buildRecipeCss(timelineItemRecipe)), 30_000)

const rule = (selector: string) => {
  const found: Record<string, string> = {}
  postcss.parse(css).walkRules((r) => void (r.selector === selector && r.walkDecls((d) => void (found[d.prop] = d.value))))
  return found
}

it('puts a colour on the dot of the item itself, not on a timeline inside it', () => {
  expect(rule('.ispa-timeline-item--success > .ispa-timeline-item__dot')['background-color']).toBe('var(--color-success)')
  // A colour of Tailwind that the tokens do not have is written out.
  expect(rule('.ispa-timeline-item--blue > .ispa-timeline-item__dot')['background-color']).not.toContain('var(')
  for (const selector of css.match(/^\.[^{]*/gm)!) expect(selector).not.toMatch(/item\S* \.ispa/)
})

it('leaves the line out after the last item and lights the dot from the state', () => {
  expect(rule('.ispa-timeline-item:last-child > .ispa-timeline-item__line').display).toBe('none')
  expect(css).toMatch(/\.ispa-timeline-item--progress\[data-state="?lit"?\] > \.ispa-timeline-item__dot \{\s+background-color: var\(--color-primary\)/)
})

it('scales the fill with --fill, full by default', () => {
  const fill = rule('.ispa-timeline-item__line-fill')
  expect(fill['--fill']).toBe('1')
  expect(fill.scale).toContain('var(--fill)')
})

it('has a transition only for people who did not ask for less motion', () => {
  const dot = rule('.ispa-timeline-item--progress > .ispa-timeline-item__dot')
  expect(css).toMatch(/prefers-reduced-motion: reduce[^}]*transition-property: none/)
  expect(css).toContain('transition-duration: var(--transition-duration-base)')
  expect(Object.keys(dot).length).toBeGreaterThan(0)
  expect(css).not.toContain('--tw-')
})

it('has the list without markers', async () => {
  expect(await buildRecipeCss(timelineRecipe)).toMatch(/list-style-type: none/)
})
