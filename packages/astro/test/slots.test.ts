// @vitest-environment node
import { experimental_AstroContainer as AstroContainer } from 'astro/container'
// @ts-ignore jsdom comes without types; the one value taken from it is a Document.
import { JSDOM } from 'jsdom'
import { describe, expect, it } from 'vitest'
import Slots from './pages/slots.astro'

const { document } = new JSDOM(await (await AstroContainer.create()).renderToString(Slots)).window
const at = (id: string) => document.getElementById(id)!

describe('tree without nodes', () => {
  it('says that there is no data, or draws the slot `empty`', () => {
    expect(at('plain').textContent!.trim()).toBe('No data')
    expect(at('plain').className).toBe('ispa-tree__empty mine')
    expect(at('own').innerHTML.trim()).toBe('<b>Nothing here</b>')
  })
})

describe('switch texts', () => {
  const text = (id: string, name: string) => at(id).closest('label')!.querySelector(`.ispa-switch__text-${name}`)
  it('writes both texts, as a prop or a slot', () => {
    expect([text('both', 'on')!.textContent, text('both', 'off')!.textContent]).toEqual(['Open', 'Closed'])
    expect([text('markup', 'on')!.innerHTML, text('markup', 'off')!.innerHTML]).toEqual(['<i>Yes</i>', '<i>No</i>'])
  })
  it('shows a text for off alone, and one text for both states when only textOn is given', () => {
    expect([text('off', 'on'), text('off', 'off')!.textContent]).toEqual([null, 'Closed'])
    expect(text('one', 'on')).toBeNull()
    expect(at('one').closest('label')!.textContent!.trim()).toBe('Notify me')
  })
})

describe('popconfirm slots', () => {
  it('gives the markup of the slots `title` and `description` to the tag, and none when they are strings', () => {
    const template = (name: string) => at('marked').querySelector<HTMLTemplateElement>(`:scope > template[data-part="${name}"]`)!.innerHTML
    expect(template('title')).toBe('<b>Delete <i>3</i> posts?</b>')
    expect(template('description')).toBe('<em>For good.</em>')
    expect(at('text').querySelector('template')).toBeNull()
    expect(at('text').getAttribute('question')).toBe('Delete?')
  })
})
