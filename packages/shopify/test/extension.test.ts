// The rules of Shopify for a theme app extension: its own check of the Liquid and the schemas, and the limits it sets for a published one.
import { readFileSync, readdirSync, statSync } from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { gzipSync } from 'node:zlib'
import { allChecks, check, ConfigTarget, extractDocDefinition, FileType, JSONValidator, toSourceCode, type AbstractFileSystem, type Config, type LiquidSourceCode } from '@shopify/theme-check-common'
import { ThemeLiquidDocsManager } from '@shopify/theme-check-docs-updater'
import { describe, expect, it } from 'vitest'
import { blocks, extension } from '../scripts/build.ts'
import { schemaOf, type Json } from '../scripts/liquid.ts'

const files = readdirSync(extension, { recursive: true, encoding: 'utf8' }).filter((file) => statSync(path.join(extension, file)).isFile())
const read = (file: string) => readFileSync(path.join(extension, file), 'utf8')
const size = (list: string[]) => list.reduce((sum, file) => sum + statSync(path.join(extension, file)).size, 0)

const root = pathToFileURL(extension).href
const docs = new ThemeLiquidDocsManager()

it('has nothing to say for the theme check of Shopify', async () => {
  const fs: AbstractFileSystem = {
    readFile: async (uri) => readFileSync(new URL(uri), 'utf8'),
    stat: async (uri) => ({ type: FileType.File, size: statSync(new URL(uri)).size }),
    readDirectory: async (uri) => readdirSync(new URL(uri), { withFileTypes: true }).map((entry) => [`${uri}/${entry.name}`, entry.isDirectory() ? FileType.Directory : FileType.File]),
  }
  const theme = files.filter((file) => /\.(liquid|json)$/.test(file)).map((file) => toSourceCode(`${root}/${file}`, read(file)))
  // `targets` names what a check is for; one that names nothing is for all.
  const checks = allChecks.filter(({ meta }) => !meta.targets?.length || meta.targets.includes(ConfigTarget.ThemeAppExtension) || meta.targets.includes(ConfigTarget.Recommended))
  const config: Config = { settings: Object.fromEntries(checks.map(({ meta }) => [meta.code, { enabled: true }])), checks, context: 'app', rootUri: root }
  const snippets = new Map(theme.filter(({ uri }) => uri.includes('/snippets/')).map((file) => [path.relative(root, file.uri), file as LiquidSourceCode]))
  const offenses = await check(theme, config, {
    fs,
    themeDocset: docs,
    jsonValidationSet: docs,
    getDocDefinition: async (name) => {
      const file = snippets.get(name)
      return file && !(file.ast instanceof Error) ? extractDocDefinition(file.uri, file.ast) : undefined
    },
  })
  expect(offenses.map(({ check: name, uri, start, message }) => `${path.relative(root, uri)}:${start.line + 1} ${name}: ${message}`)).toEqual([])
}, 60_000)

it('stays below the limits', () => {
  expect(size(files)).toBeLessThan(10_000_000)
  expect(blocks.length).toBeLessThanOrEqual(30)
  expect(size(files.filter((file) => file.endsWith('.liquid')))).toBeLessThan(100_000)
  for (const file of files.filter((name) => name.startsWith('locales/'))) expect(size([file]), file).toBeLessThan(15_000)
  for (const file of files.filter((name) => name.startsWith('assets/'))) expect(gzipSync(read(file)).length, file).toBeLessThan(10_000)
})

const texts = (tree: Json, before = ''): Record<string, string> =>
  Object.fromEntries(Object.entries(tree).flatMap(([key, value]) => (typeof value === 'string' ? [[before + key, value]] : Object.entries(texts(value, `${before}${key}.`)))))

describe.each([['', /'([\w.]+)' \| t\b/g], ['.schema', /"t:([\w.]+)"/g]])('locales%s', (kind, use) => {
  const english = texts(JSON.parse(read(`locales/en.default${kind}.json`)))
  const vietnamese = texts(JSON.parse(read(`locales/vi${kind}.json`)))
  it('has the same texts in both languages', () => expect(Object.keys(vietnamese)).toEqual(Object.keys(english)))
  it('keeps the values in a text', () => {
    const values = (text: string) => text.match(/\{\{\s*\w+\s*\}\}|<\/?\w+>/g) ?? []
    for (const [key, text] of Object.entries(english)) expect(values(vietnamese[key]!), key).toEqual(values(text))
  })
  it('has the texts that are used, and no other', () => {
    const used = new Set(files.filter((file) => file.endsWith('.liquid')).flatMap((file) => [...read(file).matchAll(use)].map(([, key]) => key!)))
    // A text with a number has one form for each kind of number.
    expect([...used].sort()).toEqual([...new Set(Object.keys(english).map((key) => key.replace(/\.(one|other)$/, '')))].sort())
  })
  if (kind) it('has short names', () => Object.entries({ ...vietnamese, ...english }).forEach(([key, text]) => key.startsWith('blocks.') && expect(text.length, text).toBeLessThanOrEqual(25)))
})

describe.each(blocks)('%s', (block) => {
  const schema = schemaOf(block)
  const assets = files.filter((file) => file.startsWith('assets/')).map((file) => path.basename(file))
  it('names its own files, and has the colors', () => {
    expect(schema.name).toBe(`t:blocks.${block.replaceAll('-', '_')}`)
    expect(schema.target).toBe('content')
    expect(schema.stylesheet).toBe(`${block}.css`)
    expect(schema.javascript).toBe(assets.includes(`${block}.js`) ? `${block}.js` : undefined)
    expect((schema.settings as Json[]).slice(-3).map(({ id, content }) => id ?? content)).toEqual(['t:labels.colors', 'scheme', 'accent'])
  })
  it('has settings that the theme editor knows, and uses each', async () => {
    // The theme check leaves the schema of an app block out. Its settings are those of a section, with `autofill` added.
    const settings = (schema.settings as Json[]).map(({ autofill: _, ...setting }) => setting)
    const validator = await JSONValidator.create(docs, { context: 'theme' } as Config)
    const problems = await validator!.validate(`${root}/sections/${block}.liquid`, JSON.stringify({ name: schema.name, settings }))
    expect(problems.map(({ message }) => message)).toEqual([])
    const ids = settings.flatMap(({ id }) => id ?? [])
    const used = new Set([...`${read(`blocks/${block}.liquid`)}${read('snippets/look.liquid')}`.matchAll(/block\.settings\.(\w+)/g)].map(([, id]) => id!))
    // `item_1` to `item_6` are read by their number.
    const numbered = [...read(`blocks/${block}.liquid`).matchAll(/'(\w+_)' \| append: /g)].map(([, start]) => start!)
    expect(ids.filter((id) => !used.has(id) && !numbered.some((start) => id.startsWith(start)))).toEqual([])
    expect([...used].filter((id) => !ids.includes(id))).toEqual([])
  })
  it('leaves the theme alone', () => {
    // No selector without a class or a tag of ours, so nothing else on the page changes.
    const css = read(`assets/${block}.css`).replace(/\/\*[\s\S]*?\*\//g, '').replace(/@keyframes[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '')
    const strange = [...css.matchAll(/([^{}]+)\{/g)].map(([, selector]) => selector!.trim()).filter((selector) => !selector.startsWith('@') && !selector.includes('ispa-'))
    expect(strange).toEqual([])
    expect(css).not.toMatch(/[\d.]rem\b/)
  })
})
