// Every sample of the plain HTML package, written with the components of this one, is the same page.
import { readFileSync } from 'node:fs'
import path from 'node:path'
import type { AstroComponentFactory } from 'astro/runtime/server/index.js'
import { experimental_AstroContainer as AstroContainer } from 'astro/container'
import { describe, expect, it } from 'vitest'
import { normal } from '../../html/test/same-markup.ts'

const samples = import.meta.glob<string>('../../../apps/docs/src/html/*/*.html', { query: '?raw', import: 'default' })
const examples = import.meta.glob<{ default: AstroComponentFactory }>('../examples/*/*.astro')
const nameOf = (file: string) => file.split('/').slice(-2).join('/').replace(/\.\w+$/, '')
const container = await AstroContainer.create()

describe.each(Object.entries(samples).map(([file, load]) => ({ name: nameOf(file), load })))('$name', ({ name, load }) => {
  const file = `../examples/${name}.astro`
  it.runIf(file in examples)('is the sample', async () => {
    const example = (await examples[file]!()).default
    expect(normal(await container.renderToString(example))).toBe(normal(await load()))
  })
  it('is made of components', () => {
    expect(Object.keys(examples)).toContain(file)
    // The script of a page may look a part up by its class.
    const markup = readFileSync(path.join(import.meta.dirname, file), 'utf8').replace(/<script[\s\S]*?<\/script>/g, '')
    expect(markup.match(/<ispa-[\w-]+|class="[^"]*\bispa-[^"]*"/g) ?? []).toEqual([])
  })
})
