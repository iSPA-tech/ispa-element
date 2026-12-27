import { paginationRecipe } from '@ispa-tech/element-core'
import { describe, expect, it } from 'vitest'
import { buildRecipeCss } from '../src/build-recipe.ts'

describe('pagination xs on a touch device', () => {
  it('has 32px buttons, and a page size list and page field as high', async () => {
    const css = (await buildRecipeCss(paginationRecipe)).replace(/\s+/g, ' ')
    expect(css).toContain('.ispa-pagination__item--xs { min-width: 24px; height: 24px; }')
    expect(css).toContain('@media (pointer: coarse) { .ispa-pagination__item--xs { min-width: 32px; height: 32px; } .ispa-pagination--xs :is(.ispa-select, .ispa-input) { min-height: 32px; } }')
  }, 30_000)
})
