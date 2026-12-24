import { experimental_AstroContainer as AstroContainer } from 'astro/container'
import { expect, it } from 'vitest'
import Cells from './pages/cells.astro'

it('writes a text of the page as text, never as markup', async () => {
  const page = await (await AstroContainer.create()).renderToString(Cells)
  expect(page).not.toContain('<img')
  // Three cells, a tab, three parts of a panel, a node, and two parts of a step.
  expect(page.match(/&lt;img src=x/g)).toHaveLength(10)
  expect(page).toContain('<b>&lt;img')
})
