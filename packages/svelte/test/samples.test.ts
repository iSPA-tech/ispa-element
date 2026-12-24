// Every sample of the plain HTML package, written with the components of this one, is the same page when it comes from the server.
import { readFileSync } from 'node:fs'
import path from 'node:path'
import type { Component } from 'svelte'
import { render } from 'svelte/server'
import { describe, expect, it } from 'vitest'
import { normal } from '../../html/test/same-markup.ts'

/**
 * What a page of plain HTML does with attributes, a page in Svelte does with its state: it opens a dialog, sorts a table, keeps a form from being sent and shows
 * that a button is busy. Svelte also names the empty option as the chosen one.
 */
const stateless = (html: string) =>
  html
    .replace(/<\/?ispa-table>/g, '')
    .replace(/<span class="ispa-button__spinner[^>]* hidden(?:="")?><\/span>/g, '')
    .replace(/ (?:command|commandfor|data-sort|data-value)="[^"]*"| value="ok"| onsubmit="return false"/g, '')
    .replace(/(<option value="") selected(?:="")?/g, '$1')

const samples = import.meta.glob<string>('../../../apps/docs/src/html/*/*.html', { query: '?raw', import: 'default' })
const examples = import.meta.glob<{ default: Component }>('../../../apps/docs/src/svelte/*/*.svelte')

describe.each(Object.keys(samples).map((file) => ({ name: file.split('/').slice(-2).join('/').replace('.html', ''), file })))('$name', ({ name, file }) => {
  const example = `../../../apps/docs/src/svelte/${name}.svelte`
  it.runIf(example in examples)('is the sample', async () => {
    const page = render((await examples[example]!()).default).body
    expect(normal(stateless(page))).toBe(normal(stateless(await samples[file]!())))
  })
  it('is made of components', () => {
    expect(Object.keys(examples)).toContain(example)
    const markup = readFileSync(path.join(import.meta.dirname, example), 'utf8').replace(/<script[\s\S]*?<\/script>/g, '')
    expect(markup.match(/<ispa-[\w-]+|class="[^"]*\bispa-[^"]*"/g) ?? []).toEqual([])
  })
})
