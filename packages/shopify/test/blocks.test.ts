// Every block, rendered as a store would: the components in it are those of the other packages, class for class.
import { readFileSync } from 'node:fs'
import path from 'node:path'
// @ts-ignore jsdom comes without types; the one value taken from it is a Document.
import { JSDOM } from 'jsdom'
import * as components from '@ispa-tech/element-svelte'
import { createRawSnippet, type Component } from 'svelte'
import { render } from 'svelte/server'
import { describe, expect, it } from 'vitest'
import { normal } from '../../html/test/same-markup.ts'
import { blocks } from '../scripts/build.ts'
import { renderBlock } from '../scripts/liquid.ts'
import type { Cases } from './cases.ts'

const cases = Object.fromEntries(Object.entries(import.meta.glob<{ default: Cases }>(['./cases/*.ts', '!./cases/*.gate.ts'], { eager: true })).map(([file, module]) => [path.basename(file, '.ts'), module.default]))
/** The place of a component in the block is a class of the block. */
const placeless = (html: string) => html.replace(/ ispa-store__\w+(?=[ "])/g, '')
const parse = (html: string): Document => new JSDOM(`<!doctype html><body>${html}`).window.document

/** `{ html }` becomes a snippet, wherever it stands in the props; and so does the text of `children`. */
function props(value: unknown, name = ''): unknown {
  if (Array.isArray(value)) return value.map((entry) => props(entry))
  if (value && typeof value === 'object') {
    if ('html' in value) return createRawSnippet(() => ({ render: () => `<!---->${value.html}` }))
    return Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, props(entry, key)]))
  }
  return name === 'children' ? createRawSnippet(() => ({ render: () => `<!---->${value}` })) : value
}

it('has cases for every block', () => expect(Object.keys(cases).sort()).toEqual(blocks))

describe.each(blocks)('%s', (block) => {
  const css = () => readFileSync(path.join(import.meta.dirname, `../dist/element/assets/${block}.css`), 'utf8')

  it.each(Object.entries(cases[block] ?? {}))('%s', async (_, scene) => {
    const written = await renderBlock(block, scene)
    if (scene.empty) return expect(written.trim()).toBe('')
    const page = parse(written)
    const root = page.querySelector('.ispa-store')!
    expect(root.hasAttribute('data-shopify-editor-block'), 'the theme editor finds the block').toBe(true)
    expect(page.querySelectorAll('.ispa-store')).toHaveLength(1)
    expect(written, 'every text and setting is there').not.toMatch(/undefined|\[object|NaN|\{\{|\{%/)

    // Side by side, so that a missing component does not go unnoticed: the parts of the page that are not in the list stay in the text.
    let last: Element | null = null
    for (const [name, given] of scene.same ?? []) {
      const wanted = normal(placeless(render(components[name as keyof typeof components] as Component, { props: props(given) as object }).body))
      const first = parse(wanted.split('\n')[0]!).body.firstElementChild!
      const found = [...root.querySelectorAll(first.classList[0] ? `.${first.classList[0]}` : first.localName)].filter((el) => !last || last.compareDocumentPosition(el) & 4)
      expect(found.length, `${name} is on the page`).toBeGreaterThan(0)
      expect(normal(placeless(found[0]!.outerHTML))).toBe(wanted)
      last = found[0]!
    }

    // A class that no stylesheet of the block knows is a slip of the pen.
    const known = css()
    const own = new Set([...root.querySelectorAll('[class*="ispa-"]'), root].flatMap((el) => [...el.classList].filter((name) => name.startsWith('ispa-'))))
    const unstyled = [...own].filter((name) => name.includes('__') && !name.includes('--') && !new RegExp(`\\.${name}(?![\\w-])`).test(known))
    expect(unstyled).toEqual([])
  })
})
