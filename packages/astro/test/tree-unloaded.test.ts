// @vitest-environment node
import { experimental_AstroContainer as AstroContainer } from 'astro/container'
// @ts-ignore jsdom comes without types; the one value taken from it is a Document.
import { JSDOM } from 'jsdom'
import { expect, it } from 'vitest'
import Page from './pages/tree-unloaded.astro'

const { document, FormData } = new JSDOM(await (await AstroContainer.create()).renderToString(Page)).window

it('a checked key of a tree whose node is not there is sent, and stands in the node that is its parent', () => {
  const sent = [...document.querySelectorAll('form')].map((form) => new FormData(form as HTMLFormElement).getAll('rights').sort())
  expect(sent).toEqual([['old', 'pages', 'write'], ['write']])
  expect(document.querySelector('input[value="write"]')!.closest('li')!.dataset.key).toBe('books')
  expect(document.querySelector('input[value="old"]')!.parentElement!.id).toBe('tree')
})
