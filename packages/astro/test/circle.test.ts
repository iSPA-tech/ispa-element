// @vitest-environment node
import { experimental_AstroContainer as AstroContainer } from 'astro/container'
import { expect, it } from 'vitest'
import Circle from './pages/circle.astro'

// Astro writes a script to a page once. A label that is rendered a second time, only to look at it, took the script of the whole page with it.
it('keeps the script of a component in the label of a circle button', async () => {
  const html = await (await AstroContainer.create()).renderToString(Circle)
  expect(html.match(/<script\b/g)).toHaveLength(1)
  expect(html).toContain('Inbox')
  expect(html).not.toContain('ispa-button--icon-only')
})
