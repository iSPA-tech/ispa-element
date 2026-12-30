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
  checkbox: [/<input(?=[^>]*type="checkbox")(?=[^>]* checked)/, /I agree to the terms/],
  switch: [/role="switch"/, /Two-step sign-in/],
  textarea: [/<textarea[^>]*>Call first<\/textarea>/],
  'date-picker': [/<input[^>]*type="date"/, /2026-12-14/],
  tabs: [/aria-selected="true"[^>]*>\s*Details/, /Details body\./],
  breadcrumb: [/aria-current="page"[^>]*>\s*Desk lamp/],
  card: [/href="#edit"/, /Leave the parcel/],
  drawer: [/<dialog[^>]*id="edit"/, /The page behind waits/],
  popconfirm: [/<ispa-popconfirm[^>]*question="Delete this tag\?"/, /<button[^>]*type="submit"/],
  'range-picker': [/2026-12-10[\s\S]*2026-12-14/, /aria-label="Departure"/],
  'radio-group': [/<input(?=[^>]*type="radio")(?=[^>]*value="draft")(?=[^>]* checked)/, /Published/],
  'checkbox-group': [/<input(?=[^>]*type="checkbox")(?=[^>]*value="mon")(?=[^>]* checked)/, /Tuesday/],
  'chip-group': [/<input(?=[^>]*type="checkbox")(?=[^>]*value="cafe")(?=[^>]* checked)/, /Kind of place/],
  'input-number': [/<input(?=[^>]*type="number")(?=[^>]*value="2")(?=[^>]*max="5")/],
  popover: [/popovertarget="filters"/, /<div[^>]*id="filters"/, /Only posts that are published/],
  empty: [/No orders yet[\s\S]*Create an order/],
}

describe('the examples of the registry', () => {
  it('are each run here', () => {
    expect(Object.keys(examples).map((file) => file.slice('./examples/'.length, -'.astro'.length)).sort()).toEqual(Object.keys(shows).sort())
  })

  it.each(Object.entries(shows))('%s renders on a server', async (name, expected) => {
    const html = await container.renderToString((await examples[`./examples/${name}.astro`]!()).default)
    for (const pattern of expected) expect(html).toMatch(pattern)
  })
})
