import { describe, expect, it } from 'vitest'
import {
  buttonRecipe, checkboxRecipe, FIELD_DISABLED, FIELD_TONE, inputRecipe, modalRecipe, progressRecipe, radioRecipe, recipeClasses,
  segmentedRecipe, selectRecipe, sliderRecipe, switchRecipe, tabsRecipe, textareaRecipe,
} from '../src/index.ts'

// Windows forced colours removes box shadows and replaces background colours. A state drawn with one of them needs a rule of its own,
// with a system colour. The browser check is packages/gate/src/forced-colors.spec.ts.
const forced = (classes: string) => classes.split(' ').filter((name) => name.startsWith('forced-colors:'))

describe('forced colours', () => {
  it('draws the box of a checkbox and a radio with a border, and fills a chosen one', () => {
    for (const recipe of [checkboxRecipe, radioRecipe]) {
      const input = forced(recipeClasses(recipe).parts.input!)
      expect(input).toContain('forced-colors:border-[CanvasText]')
      expect(input).toContain('forced-colors:checked:border-[Highlight]')
      expect(input).toContain('forced-colors:disabled:border-[GrayText]')
    }
    expect(forced(recipeClasses(checkboxRecipe).parts.tick!)).toEqual(['forced-colors:text-[HighlightText]'])
    expect(forced(recipeClasses(checkboxRecipe).parts.bar!)).toEqual(['forced-colors:text-[HighlightText]'])
  })

  it('gives a switch that is on another track and knob than one that is off', () => {
    const on = recipeClasses(switchRecipe, { on: true }).parts
    const off = recipeClasses(switchRecipe, { off: true }).parts
    expect(forced(on.track!)).toContain('forced-colors:bg-[Highlight]')
    expect(forced(off.track!)).not.toContain('forced-colors:bg-[Highlight]')
    expect(forced(on.knob!)).toEqual(['forced-colors:bg-[HighlightText]'])
    expect(forced(off.knob!)).toEqual(['forced-colors:bg-[CanvasText]'])
  })

  it('draws the value of a slider and of a progress bar, whatever the tone', () => {
    expect(forced(recipeClasses(sliderRecipe).parts.track!)).toEqual(['forced-colors:bg-[Highlight]'])
    expect(forced(recipeClasses(sliderRecipe, { state: 'disabled' }).parts.track!)).toEqual(['forced-colors:bg-[GrayText]'])
    expect(forced(recipeClasses(sliderRecipe).parts.rail!)).toContain('forced-colors:border-[CanvasText]')
    for (const tone of Object.keys(progressRecipe.variants.tone!))
      expect(forced(recipeClasses(progressRecipe, { tone }).parts.bar!)).toEqual(['forced-colors:bg-[Highlight]'])
  })

  it('marks the chosen tab and segment', () => {
    expect(forced(recipeClasses(tabsRecipe).parts.tab!)).toContain('forced-colors:aria-selected:after:bg-[Highlight]')
    expect(forced(recipeClasses(tabsRecipe, { type: 'card', size: false }).parts.tab!)).toContain('forced-colors:aria-selected:bg-[Highlight]')
    expect(forced(recipeClasses(segmentedRecipe).parts.option!)).toContain('forced-colors:aria-checked:bg-[Highlight]')
  })

  it('says the same for the states of plain HTML', () => {
    const states = (recipe: typeof switchRecipe) => (recipe.states ?? []).flatMap((state) => Object.values(state.styles).join(' ').split(' '))
    expect(states(switchRecipe)).toEqual(expect.arrayContaining(['forced-colors:bg-[Highlight]', 'forced-colors:bg-[HighlightText]']))
    expect(states(segmentedRecipe)).toContain('forced-colors:bg-[Highlight]')
    expect(states(sliderRecipe)).toContain('forced-colors:bg-[GrayText]')
    expect(states(tabsRecipe)).toContain('forced-colors:text-[GrayText]')
  })

  it('draws the edge of every button that is not a link, and gives a link the colour of one', () => {
    for (const look of Object.keys(buttonRecipe.variants.look!)) {
      const classes = forced(recipeClasses(buttonRecipe, { look }).root)
      if (look.startsWith('link')) expect(classes, look).toContain('forced-colors:text-[LinkText]')
      else if (!look.startsWith('dashed')) expect(classes, look).toContain('forced-colors:border')
    }
    expect(forced(recipeClasses(buttonRecipe).parts.spinner!)).toEqual(['forced-colors:border-r-[ButtonFace]'])
  })

  it('draws a disabled button and field in GrayText', () => {
    const off = (buttonRecipe.states ?? []).find((state) => state.selector.startsWith(':is(:disabled'))!
    for (const classes of Object.values(off.styles)) expect(forced(classes)).toContain('forced-colors:text-[GrayText]')
    expect(forced(FIELD_DISABLED)).toEqual(expect.arrayContaining(['forced-colors:border-[GrayText]', 'forced-colors:text-[GrayText]']))
    for (const recipe of [inputRecipe, textareaRecipe, selectRecipe]) {
      const disabled = (recipe.states ?? []).find((state) => state.part === 'field' && state.selector === ':has(> :disabled)')!
      expect(forced(disabled.styles['']!), recipe.block).toEqual(expect.arrayContaining(['forced-colors:border-[GrayText]', 'forced-colors:text-[GrayText]']))
    }
  })

  it('draws the edge of a field and of the dialog, and a thicker one on an invalid field', () => {
    for (const recipe of [inputRecipe, textareaRecipe, selectRecipe]) {
      expect(forced(recipeClasses(recipe).parts.field!), recipe.block).toContain('forced-colors:border')
      expect(forced(recipeClasses(recipe, { tone: 'error' }).parts.field!), recipe.block).toContain('forced-colors:border-2')
      const invalid = (recipe.states ?? []).find((state) => state.selector === ':has(> [aria-invalid="true"])')!
      expect(forced(invalid.styles['']!), recipe.block).toContain('forced-colors:border-2')
    }
    expect(forced(FIELD_TONE.error!)).toContain('forced-colors:border-2')
    expect(forced(recipeClasses(modalRecipe).parts.panel!)).toContain('forced-colors:border')
  })

  it('marks the row of the keyboard and a disabled row of a list', () => {
    expect(forced(recipeClasses(selectRecipe, { active: true }).parts.option!)).toContain('forced-colors:outline-[Highlight]')
    expect(forced(recipeClasses(selectRecipe, { off: true }).parts.option!)).toContain('forced-colors:text-[GrayText]')
    expect(forced(recipeClasses(selectRecipe).parts.list!)).toContain('forced-colors:border')
  })
})
