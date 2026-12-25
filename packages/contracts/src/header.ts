import type { Contract } from './index.ts'

/** Docs host used in generated headers. Placeholder until the owner confirms the docs domain. */
export const DOCS_HOST = 'element.ispa.tech'

const list = (items: string[]) => (items.length ? items.join(', ') : 'none')

/** Render the HTML comment block that opens every component file. Output is deterministic. */
export function renderHeader(c: Contract): string {
  const props = Object.keys(c.api.props)
  const footprint = [
    c.footprint.width,
    c.footprint.min_width && `min-width ${c.footprint.min_width}`,
    c.footprint.height && `height ${c.footprint.height}`,
  ].filter(Boolean)
  return [
    '<!--',
    `  What it does: ${c.summary}`,
    `  How to use it: props ${list(props)}; slots ${list(c.api.slots)}; events ${list(c.api.events)}.`,
    `  Footprint: ${footprint.join(', ')}.`,
    `  Needs: ${list(c.depends_on)}.`,
    `  Docs: https://${DOCS_HOST}/components/${c.id}`,
    '-->',
  ].join('\n')
}
