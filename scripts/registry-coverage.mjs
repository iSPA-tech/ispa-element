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
      return { available: 'A', unverified: 'U', missing: '-' }[one.status] + (one.example ? ' e' : '') + (one.gate_examples ? ' g' : '')
    }))
const total = (test) => ADAPTERS.map((adapter) => names.filter((name) => test(details.get(`${adapter}/${name}`))).length)
row('**Total**', `${names.length}`, ...total((one) => one.status !== 'missing'))
row('', 'available', ...total((one) => one.status === 'available'))
row('', 'with a tested example', ...total((one) => one.example))
row('', 'with a gate page', ...total((one) => one.gate_examples))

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
const there = bytes([...details].filter(([, one]) => one.status !== 'missing').map(([name]) => `${name}.json`))
line('Details that exist, mean', there, Math.round(sum(there) / there.length))
line('Details that exist, median', there, there[Math.floor(there.length / 2)])
line('Details that exist, largest', there, there.at(-1))
line('Details that say "missing", mean', [...details].filter(([, one]) => one.status === 'missing'), Math.round(sum(bytes([...details].filter(([, one]) => one.status === 'missing').map(([name]) => `${name}.json`))) / ([...details].filter(([, one]) => one.status === 'missing').length || 1)))
const every = [...bytes([...details.keys()].map((name) => `${name}.json`)), ...bytes(['catalog.json', 'index.json'])]
line('All', every, sum(every))
