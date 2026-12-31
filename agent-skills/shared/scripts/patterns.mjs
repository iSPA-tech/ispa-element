// The `pattern` command: small source files to copy, one folder each under ../patterns. Reads only, except `--write` of the index
// when this file is run by itself.
import { existsSync, readdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { rank, vocabulary } from './find.mjs'
import { textOf } from './paths.mjs'

const FOLDER = fileURLToPath(new URL('../patterns', import.meta.url))
const INDEX = fileURLToPath(new URL('../data/patterns.json', import.meta.url))
/** The release the pattern files are compiled and tested against (examples/patterns in the repository). */
export const TESTED_WITH = '2026.12.26'
const WRITTEN = ['vue', 'react', 'blade']

const list = (value) => value.replace(/^\[|\]$/g, '').split(',').map((v) => v.trim()).filter(Boolean)

/** The front matter of a pattern.md: `key: text` and `key: [a, b]`, nothing else. */
export function frontMatter(text) {
  const [, head, body] = text.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/) ?? []
  if (head === undefined) throw new Error('no front matter')
  const fields = Object.fromEntries(head.split('\n').map((line) => {
    const at = line.indexOf(': ')
    const value = line.slice(at + 2)
    return [line.slice(0, at), value.startsWith('[') ? list(value) : value]
  }))
  return { fields, body: body.trim() }
}

export function buildIndex(folder = FOLDER) {
  const patterns = readdirSync(folder, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort().map((id) => {
    const { fields } = frontMatter(textOf(join(folder, id, 'pattern.md')))
    const adapters = {}
    const unavailable = {}
    for (const adapter of WRITTEN) {
      if (fields[adapter]) adapters[adapter] = { files: readdirSync(join(folder, id, adapter)).sort().map((file) => `${adapter}/${file}`), components: fields[adapter] }
      // A guide is text only: it names no adapter and no reason.
      else if (fields[`no_${adapter}`]) unavailable[adapter] = fields[`no_${adapter}`]
    }
    return { id, title: fields.title, summary: fields.summary, en: fields.en, vi: fields.vi, adapters, unavailable }
  })
  return { note: 'Generated from the front matter of patterns/*/pattern.md by scripts/patterns.mjs --write. Do not edit.', testedWith: TESTED_WITH, patterns }
}

const data = (name) => JSON.parse(textOf(fileURLToPath(new URL(`../data/${name}`, import.meta.url))))
const adaptersOf = (p) => Object.keys(p.adapters).join(' ')
const isGuide = (p) => !adaptersOf(p) && !Object.keys(p.unavailable).length

/** Patterns for a need in English or Vietnamese: the word search of `find`, over the keywords of the patterns. */
export function match(question, index = data('patterns.json')) {
  const { synonyms, stop, neutral } = data('needs.json')
  const components = Object.fromEntries(index.patterns.map((p) => [p.id, { en: [...p.en, p.title], vi: p.vi }]))
  const result = rank(question, vocabulary({ synonyms, stop, neutral, components, none: [] }, index.patterns.map((p) => ({ name: p.id, summary: p.summary }))))
  const byId = (found) => found.map((f) => index.patterns.find((p) => p.id === f.name))
  return { fits: byId(result.fits).slice(0, 3), near: byId(result.near).slice(0, 3) }
}

const row = (p, adapter) => (isGuide(p) ? `  ${p.id} [guide] ${p.summary}` : `  ${p.id} [${adaptersOf(p)}] ${p.summary}${adapter && !p.adapters[adapter] ? ` (NOT for ${adapter})` : ''}`)
const why = (p, adapter) => p.unavailable[adapter] ?? `No ${adapter} version was written or tested.`

/**
 * `asked`: the words after `pattern`. `adapter`: only when the person wrote `--adapter`, because it asks for the source.
 * `installed`: the number of that adapter in the project, if any.
 */
export function pattern(asked, adapter, installed = () => null) {
  const index = data('patterns.json')
  const text = asked.join(' ').trim()
  const one = index.patterns.find((p) => p.id === text.toLowerCase())
  if (!text)
    return [`patterns (source to copy, tested with ${index.testedWith}):`, ...index.patterns.filter((p) => !isGuide(p)).map((p) => row(p, adapter)),
      `guides: ${index.patterns.filter(isGuide).map((p) => p.id).join(' ')}`,
      'pattern <words> searches; pattern <id> explains; --adapter <name> prints its source.'].join('\n')
  if (!one) {
    const { fits, near } = match(text, index)
    if (fits.length) return [`pattern "${text}":`, ...fits.map((p) => row(p, adapter)), `next: pattern ${fits[0].id}${adapter ? ` --adapter ${adapter}` : ''}`].join('\n')
    if (near.length) return [`NO PATTERN clearly fits "${text}"; closest, read before you use one:`, ...near.map((p) => row(p, adapter))].join('\n')
    return `NO PATTERN for "${text}". \`pattern\` lists them all; otherwise compose from the components (\`find\`, \`show\`).`
  }
  if (!adapter || isGuide(one)) {
    const { body } = frontMatter(textOf(join(FOLDER, one.id, 'pattern.md')))
    if (isGuide(one)) return [`${one.id}: ${one.title}`, one.summary, '', body].join('\n')
    return [`${one.id}: ${one.title}`, one.summary,
      ...WRITTEN.map((a) => (one.adapters[a] ? `${a}: components ${one.adapters[a].components.join(', ')}` : `${a}: NOT AVAILABLE. ${why(one, a)}`)),
      '', body, '', `source: pattern ${one.id} --adapter <${Object.keys(one.adapters).join('|')}> (tested with ${index.testedWith})`].join('\n')
  }
  const entry = one.adapters[adapter]
  if (!entry) return `${one.id}: NOT AVAILABLE for ${adapter}. ${why(one, adapter)}\navailable: ${adaptersOf(one) || 'none'}`
  const number = installed(adapter)
  return [
    ...(number && number !== index.testedWith ? [`WARNING: ${adapter} ${number} is installed; this source was tested with ${index.testedWith}. Check the names with \`show\`.`] : []),
    `${one.id} (${adapter}), components ${entry.components.join(', ')}. Copy it, then change the texts, the types and the data functions.`,
    ...entry.files.flatMap((file) => [`--- ${file}`, textOf(join(FOLDER, one.id, file)).trimEnd()]),
  ].join('\n')
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  if (process.argv.includes('--write')) writeFileSync(INDEX, `${JSON.stringify(buildIndex(), null, 1)}\n`)
  else console.log(existsSync(INDEX) && textOf(INDEX) === `${JSON.stringify(buildIndex(), null, 1)}\n` ? 'patterns.json matches the front matter' : 'patterns.json is stale: run with --write')
}
