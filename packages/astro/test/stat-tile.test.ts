// @vitest-environment node
import { experimental_AstroContainer as AstroContainer } from 'astro/container'
// @ts-ignore jsdom comes without types; the one value taken from it is a Document.
import { JSDOM } from 'jsdom'
import { expect, it } from 'vitest'
import { IStatTile } from '../src/index.ts'

const container = await AstroContainer.create()
const draw = async (props: Record<string, unknown>) =>
  new JSDOM(await container.renderToString(IStatTile, { props: { format: 'currency', ...props } })).window.document.querySelector('.ispa-stat-tile__value') as HTMLElement

it('draws the currency sign on the side the locale writes it', async () => {
  const text = async (props: Record<string, unknown>) => (await draw(props)).textContent!.replace(/\s/g, '')
  expect(await text({ value: 187268, currency: 'USD' })).toBe('$187,268')
  expect(await text({ value: -187268, currency: 'USD' })).toBe('-$187,268')
  expect(await text({ value: 1234, currency: 'VND', locale: 'vi-VN' })).toBe('1.234₫')
  // A space beside the sign would show.
  expect((await draw({ value: 187268, currency: 'USD' })).innerHTML).toMatch(/unit-before">\$<\/span><span/)
})
