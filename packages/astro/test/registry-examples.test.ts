// The examples the component registry hands to a reader (test/examples/<component>.astro) are rendered here, as written.
import type { AstroComponentFactory } from 'astro/runtime/server/index.js'
import { experimental_AstroContainer as AstroContainer } from 'astro/container'
import { describe, expect, it } from 'vitest'

const examples = import.meta.glob<{ default: AstroComponentFactory }>('./examples/*.astro')
const container = await AstroContainer.create()

const shows: Record<string, RegExp[]> = {
  button: [/<button[^>]*>[\s\S]*Save/],
  input: [/<label for="name"/, /<input[^>]*id="name"[^>]*value="Ada"|<input[^>]*value="Ada"[^>]*id="name"/],
  select: [/aria-label="City"/, /Hanoi/],
  table: [/<td[^>]*>[\s\S]*Ada[\s\S]*Grace/],
  form: [/<form/, /type="submit"[\s\S]*Save/],
  'form-item': [/<label[^>]*for="name"/, /As on the card/],
  modal: [/<dialog[^>]*id="rename"/, /Rename the tag/],
  pagination: [/aria-current="page"[^>]*>\s*2/],
  tag: [/ispa-tag--success[^>]*>[\s\S]*Published/],
}

describe('the examples of the registry', () => {
  it('are one for every component the registry has', () => {
    expect(Object.keys(examples).map((file) => file.slice('./examples/'.length, -'.astro'.length)).sort()).toEqual(Object.keys(shows).sort())
  })

  it.each(Object.entries(shows))('%s renders on a server', async (name, expected) => {
    const html = await container.renderToString((await examples[`./examples/${name}.astro`]!()).default)
    for (const pattern of expected) expect(html).toMatch(pattern)
  })
})
