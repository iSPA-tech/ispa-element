#!/usr/bin/env node
// What the stored component registry covers, as Markdown tables: per component and adapter, per field, and the sizes.
//
//   node scripts/registry-coverage.mjs
import { readFileSync } from 'node:fs'
import path from 'node:path'

const dir = path.resolve(import.meta.dirname, '../packages/contracts/registry')
const text = (name) => readFileSync(path.join(dir, name), 'utf8')
const { groups, adapters } = JSON.parse(text('catalog.json'))
const ADAPTERS = Object.keys(adapters)
const names = Object.values(groups).flatMap(Object.keys)
const details = new Map(names.flatMap((name) => ADAPTERS.map((adapter) => [`${adapter}/${name}`, JSON.parse(text(`${adapter}/${name}.json`))])))
const of = (adapter) => names.map((name) => details.get(`${adapter}/${name}`)).filter((one) => one.status !== 'missing')
const row = (...cells) => console.log(`| ${cells.join(' | ')} |`)
const head = (...cells) => (row(...cells), row(...cells.map(() => '---')))
const sum = (list) => list.reduce((a, b) => a + b, 0)

console.log('### Components by adapter\n\nA: available, every name was read. U: found, not every name could be read. `-`: the adapter has none. `e`: with an example that a test runs. `g`: with a page that the browser gate opens.\n')
head('Group', 'Component', ...ADAPTERS)
for (const [group, components] of Object.entries(groups))
  for (const name of Object.keys(components))
    row(group, name, ...ADAPTERS.map((adapter) => {
      const one = details.get(`${adapter}/${name}`)
      return { available: 'A', unverified: 'U', missing: '-' }[one.status] + (one.example ? ' e' : '') + (one.examples?.gate ? ' g' : '')
    }))
const total = (test) => ADAPTERS.map((adapter) => names.filter((name) => test(details.get(`${adapter}/${name}`))).length)
row('**Total**', `${names.length}`, ...total((one) => one.status !== 'missing'))
row('', 'available', ...total((one) => one.status === 'available'))
row('', 'with a tested example', ...total((one) => one.example))
row('', 'with a gate page', ...total((one) => one.examples?.gate))

console.log('\n### Examples by kind, over the entries that exist\n\nAn entry can have more than one kind. `none`: there is no example of any kind.\n')
head('Kind', ...ADAPTERS)
const kinds = (label, test) => row(label, ...ADAPTERS.map((adapter) => of(adapter).filter((one) => test(one.examples)).length))
kinds('tested: a test of the package runs it', (one) => one.tested)
kinds('gate: a page of the repository that the browser gate opens', (one) => one.gate)
kinds('documentation: code that a text of a package shows', (one) => one.documentation.length)
kinds('documentation only', (one) => one.documentation.length && !one.tested && !one.gate)
kinds('none', (one) => one.missing)

console.log('\n### Metadata accuracy: the state of each group, over the entries that exist\n\n`verified`: an independent check compared it (`by`). `extracted`: the generator read it and nothing else compared it.\n')
const STATES = ['verified', 'extracted', 'partial', 'unknown', 'unsupported', 'not_applicable']
head('Group', 'Adapter', ...STATES, 'Checked by')
const groupsOfStates = Object.keys(of('vue')[0].states)
for (const group of groupsOfStates)
  for (const adapter of ADAPTERS) {
    const list = of(adapter).map((one) => one.states[group])
    row(group, adapter, ...STATES.map((state) => list.filter((one) => one.state === state).length || ''), [...new Set(list.map((one) => one.by).filter(Boolean))].join(', '))
  }

console.log('\n### Mapping by component and status\n\nCells of the five adapters beside Vue, whose names are those of the contract.\n')
const MAPPED = ['equivalent', 'renamed', 'partial', 'different', 'unsupported', 'unknown']
const cells = (list) => MAPPED.map((status) => list.filter((one) => one.status === status).length || '')
const mapped = names.filter((name) => details.get(`vue/${name}`).mapping)
const inOthers = (name) => ADAPTERS.filter((adapter) => adapter !== 'vue').flatMap((adapter) => details.get(`${adapter}/${name}`).mapping ?? [])
head('Component', 'Concepts', ...MAPPED)
for (const name of mapped) row(name, details.get(`vue/${name}`).mapping.length, ...cells(inOthers(name)))
row('**Total**', sum(mapped.map((name) => details.get(`vue/${name}`).mapping.length)), ...cells(mapped.flatMap(inOthers)))
for (const adapter of ADAPTERS.slice(1)) row(`in ${adapter}`, '', ...cells(mapped.flatMap((name) => details.get(`${adapter}/${name}`).mapping ?? [])))
console.log(`\nWithout a mapping: ${names.length - mapped.length} components.`)

console.log('\n### Fields, over the entries that exist\n\nNames with the fact, of all names of that kind in the adapter.\n')
head('Field', ...ADAPTERS)
const ratio = (label, count) => row(label, ...ADAPTERS.map((adapter) => {
  const pairs = of(adapter).map(count)
  const all = sum(pairs.map((one) => one[1]))
  return all ? `${sum(pairs.map((one) => one[0]))} / ${all}` : 'none'
}))
const values = (one, part) => Object.values(one.signatures[part] ?? {})
const inSlots = (one) => one.api.props.filter((name) => !one.signatures.props?.[name] && one.signatures.slots?.[name])
ratio('Props with a type', (one) => [values(one, 'props').filter((p) => p.type).length + inSlots(one).length, one.api.props.length])
ratio('Props with a default in the source', (one) => [values(one, 'props').filter((p) => 'default' in p).length, one.api.props.length])
ratio('Props with a comment', (one) => [values(one, 'props').filter((p) => p.doc).length, one.api.props.length])
ratio('Events with a declared signature', (one) => [values(one, 'events').filter((e) => e.type).length, one.api.events.length])
ratio('Events with the arguments where they are raised', (one) => [values(one, 'events').filter((e) => e.calls).length, one.api.events.length])
ratio('Slots with what they hand over read', (one) => [Object.keys(one.signatures.slots ?? {}).length, one.api.slots.length])
ratio('Entries whose exposed members were read', (one) => [Number(!one.signatures.not_read.includes('exposed')), 1])
ratio('Entries that expose something', (one) => [Number('exposed' in one.signatures), 1])
ratio('Entries with a two-way binding', (one) => [Number('models' in one.signatures), 1])
ratio('Entries with a message to the developer', (one) => [Number('messages' in one.signatures), 1])
ratio('Entries with a note about the adapter', (one) => [Number(one.contract.adapter_notes.length > 0), 1])
ratio('Entries with a deprecated name', (one) => [Number(one.deprecated.length > 0 || values(one, 'props').some((p) => 'deprecated' in p)), 1])

console.log('\n### Not read\n')
head('Adapter', 'What', 'Where')
for (const adapter of ADAPTERS) {
  const where = new Map()
  for (const one of of(adapter)) for (const what of one.signatures.not_read) where.set(/^(exposed|props\.type)$/.test(what) ? what : 'names', [...(where.get(/^(exposed|props\.type)$/.test(what) ? what : 'names') ?? []), /^(exposed|props\.type)$/.test(what) ? one.name : `${one.name} \`${what}\``])
  for (const [what, list] of where) row(adapter, what, what === 'names' ? list.join(', ') : `${list.length} entries`)
}

console.log('\n### Sizes\n\nThe token estimate is bytes / 4, not a count by a tokenizer.\n')
head('Files', 'Count', 'Bytes', 'Tokens (estimate)')
const bytes = (list) => list.map((name) => Buffer.byteLength(text(name))).sort((a, b) => a - b)
const line = (label, list, value) => row(label, list.length, value, Math.round(value / 4))
line('`catalog.json`', [1], bytes(['catalog.json'])[0])
line('`index.json`', [1], bytes(['index.json'])[0])
line('`lookup.json`', [1], bytes(['lookup.json'])[0])
line('`groups.json`', [1], bytes(['groups.json'])[0])
const there = bytes([...details].filter(([, one]) => one.status !== 'missing').map(([name]) => `${name}.json`))
line('Details that exist, mean', there, Math.round(sum(there) / there.length))
line('Details that exist, median', there, there[Math.floor(there.length / 2)])
line('Details that exist, largest', there, there.at(-1))
line('Details that say "missing", mean', [...details].filter(([, one]) => one.status === 'missing'), Math.round(sum(bytes([...details].filter(([, one]) => one.status === 'missing').map(([name]) => `${name}.json`))) / ([...details].filter(([, one]) => one.status === 'missing').length || 1)))
const every = [...bytes([...details.keys()].map((name) => `${name}.json`)), ...bytes(['catalog.json', 'groups.json', 'index.json', 'lookup.json'])]
line('All', every, sum(every))

console.log('\n### What the bytes of the details that exist are\n')
head('Block', 'Source', 'Bytes', 'Share')
const SOURCE = { contract: 'the contract, in the names of Vue', signatures: 'the source of the adapter', api: 'the source of the adapter', setup: 'the README of the package', mapping: 'written by hand, with quotes', states: 'the generator and the independent check', examples: 'the repository and the README files', example: 'the test of the package' }
const parts = new Map()
for (const one of details.values()) if (one.status !== 'missing') for (const [key, value] of Object.entries(one)) parts.set(SOURCE[key] ? key : 'the rest', (parts.get(SOURCE[key] ? key : 'the rest') ?? 0) + Buffer.byteLength(JSON.stringify(value)))
const whole = sum([...parts.values()])
for (const [key, size] of [...parts].sort((a, b) => b[1] - a[1])) row(key, SOURCE[key] ?? '', size, `${Math.round((100 * size) / whole)}%`)
