#!/usr/bin/env node
// What the stored component registry covers and what of it was checked, as Markdown tables. Read from the registry alone, so the same registry
// gives the same text.
//
//   node scripts/registry-coverage.mjs             print the report, with the sizes
//   node scripts/registry-coverage.mjs --write     store it in packages/contracts/REGISTRY-COVERAGE.md, without the sizes (they change with every byte)
//   node scripts/registry-coverage.mjs --check     exit 1 when the stored report is not the one of the stored registry
//   --file <path>                                  another file than that one, with --write or --check
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'

const dir = path.resolve(import.meta.dirname, '../packages/contracts/registry')
const text = (name) => readFileSync(path.join(dir, name), 'utf8')
const { groups, adapters } = JSON.parse(text('catalog.json'))
const ADAPTERS = Object.keys(adapters)
const names = Object.values(groups).flatMap(Object.keys)
const details = new Map(names.flatMap((name) => ADAPTERS.map((adapter) => [`${adapter}/${name}`, JSON.parse(text(`${adapter}/${name}.json`))])))
const of = (adapter) => names.map((name) => details.get(`${adapter}/${name}`)).filter((one) => one.status !== 'missing')
const report = []
const print = (line) => void report.push(line)
const row = (...cells) => print(`| ${cells.join(' | ')} |`)
const head = (...cells) => (row(...cells), row(...cells.map(() => '---')))
const sum = (list) => list.reduce((a, b) => a + b, 0)

print(`# Coverage of the component registry

Written by \`node scripts/registry-coverage.mjs --write\` from the stored registry. Do not edit it by hand.

**Coverage is not correctness.** Coverage says that something is in the registry: a component was found, a name was read, a concept was mapped. It does not say
that it is right. Correctness is the second table: what a check that does not use the generator compared with the packed package. A fact without such a check was
read by the generator alone, however complete it looks. A fact that was compared can still lack a name; the names that a check had to leave out are counted.
`)

print('## Coverage: what is there\n')
head('Per adapter', ...ADAPTERS)
const count = (label, test) => row(label, ...ADAPTERS.map((adapter) => of(adapter).filter(test).length))
const cellsOf = (adapter, ...status) => of(adapter).flatMap((one) => one.mapping ?? []).filter((cell) => !status.length || status.includes(cell.status)).length
row('Components with a contract', ...ADAPTERS.map(() => names.length))
count('Available: found, and every name was read', (one) => one.status === 'available')
count('Found, but a name could not be read', (one) => one.status === 'unverified')
row('Unsupported: the adapter has none', ...ADAPTERS.map((adapter) => names.length - of(adapter).length))
count('With a tested example', (one) => one.examples.tested)
count('With a page that the browser gate opens', (one) => one.examples.gate)
count('With code in the documentation of a package', (one) => one.examples.documentation.length)
count('Without any example', (one) => one.examples.missing)
count('Mapped to the other adapters', (one) => one.mapping)
row('Mapped concepts', ...ADAPTERS.map((adapter) => cellsOf(adapter)))
row('... of them unknown', ...ADAPTERS.map((adapter) => cellsOf(adapter, 'unknown')))
row('... of them unsupported', ...ADAPTERS.map((adapter) => cellsOf(adapter, 'unsupported')))
count('With something not read in the source', (one) => one.signatures.not_read.length)
count('With a name of the contract that is unknown here', (one) => Object.values(one.api.unknown ?? {}).some((list) => list.length))

print('\n## Correctness: what an independent check compared\n\nEntries that were compared, of the entries that have the fact. `0 / n`: no check of this kind, the generator alone read it. In brackets: names that the check had to leave out.\n')
head('Fact', ...ADAPTERS, 'How')
const FACTS = [
  ['Names of props', 'props', (one) => one.api.props.length], ['Names of events', 'events', (one) => one.api.events.length], ['Names of slots', 'slots', (one) => one.api.slots.length],
  ['Names of methods', 'methods', (one) => one.states.methods.state !== 'not_applicable'], ['Two-way bindings', 'models', (one) => one.states.models.state !== 'not_applicable'],
  ['The import', 'import', () => true], ['The example runs', 'example', (one) => one.example],
]
const how = (list) => [...new Set(list.filter(Boolean))].sort().join(', ')
for (const [label, group, has] of FACTS) {
  const found = (adapter) => of(adapter).filter(has)
  const good = (adapter) => found(adapter).filter((one) => one.states[group].state === 'verified')
  row(label, ...ADAPTERS.map((adapter) => (found(adapter).length ? `${good(adapter).length} / ${found(adapter).length}` : 'none')), how(ADAPTERS.flatMap((adapter) => good(adapter).map((one) => one.states[group].by))))
}
const some = (part) => (one) => Object.keys(one.signatures[part] ?? {}).length
const CHECKS = [
  ['Types of props', 'prop_types', some('props')], ['Required props', 'required', some('props')], ['Defaults of props', 'defaults', (one) => Object.values(one.signatures.props ?? {}).some((prop) => 'default' in prop)],
  ['What events hand over', 'event_signatures', (one) => Object.values(one.signatures.events ?? {}).some((event) => event.type || event.calls)], ['What slots hand over', 'slot_signatures', some('slots')],
  ['Exposed members', 'exposed', some('exposed')], ['Importable types', 'importable', some('importable')], ['The stylesheet', 'stylesheet', (one) => one.checks?.stylesheet],
]
for (const [label, fact, has] of CHECKS) {
  const found = (adapter) => of(adapter).filter((one) => has(one) || one.checks?.[fact])
  row(label, ...ADAPTERS.map((adapter) => {
    const list = found(adapter)
    const left = sum(list.map((one) => one.checks?.[fact]?.left?.length ?? 0))
    return list.length ? `${list.filter((one) => one.checks?.[fact]).length} / ${list.length}${left ? ` (${left} left out)` : ''}` : 'none'
  }), how(ADAPTERS.flatMap((adapter) => of(adapter).map((one) => one.checks?.[fact]?.by))))
}
print('\nThe quotes and names of the mapping are looked up on every run. That they were read rightly is the word of the person who wrote them, so no cell counts as compared.')

print('\n## Details\n\n### Components by adapter\n\nA: available, every name was read. U: found, not every name could be read. `-`: the adapter has none. `e`: with an example that a test runs. `g`: with a page that the browser gate opens.\n')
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

print('\n### Examples by kind, over the entries that exist\n\nAn entry can have more than one kind. `none`: there is no example of any kind.\n')
head('Kind', ...ADAPTERS)
const kinds = (label, test) => row(label, ...ADAPTERS.map((adapter) => of(adapter).filter((one) => test(one.examples)).length))
kinds('tested: a test of the package runs it', (one) => one.tested)
kinds('gate: a page of the repository that the browser gate opens', (one) => one.gate)
kinds('documentation: code that a text of a package shows', (one) => one.documentation.length)
kinds('documentation only', (one) => one.documentation.length && !one.tested && !one.gate)
kinds('none', (one) => one.missing)

print('\n### Metadata accuracy: the state of each group, over the entries that exist\n\n`verified`: an independent check compared it (`by`). `extracted`: the generator read it and nothing else compared it.\n')
const STATES = ['verified', 'extracted', 'partial', 'unknown', 'unsupported', 'not_applicable']
head('Group', 'Adapter', ...STATES, 'Checked by')
const groupsOfStates = Object.keys(of('vue')[0].states)
for (const group of groupsOfStates)
  for (const adapter of ADAPTERS) {
    const list = of(adapter).map((one) => one.states[group])
    row(group, adapter, ...STATES.map((state) => list.filter((one) => one.state === state).length || ''), [...new Set(list.map((one) => one.by).filter(Boolean))].join(', '))
  }

print('\n### Mapping by component and status\n\nCells of the five adapters beside Vue, whose names are those of the contract.\n')
const MAPPED = ['equivalent', 'renamed', 'partial', 'different', 'unsupported', 'unknown']
const cells = (list) => MAPPED.map((status) => list.filter((one) => one.status === status).length || '')
const mapped = names.filter((name) => details.get(`vue/${name}`).mapping)
const inOthers = (name) => ADAPTERS.filter((adapter) => adapter !== 'vue').flatMap((adapter) => details.get(`${adapter}/${name}`).mapping ?? [])
head('Component', 'Concepts', ...MAPPED)
for (const name of mapped) row(name, details.get(`vue/${name}`).mapping.length, ...cells(inOthers(name)))
row('**Total**', sum(mapped.map((name) => details.get(`vue/${name}`).mapping.length)), ...cells(mapped.flatMap(inOthers)))
for (const adapter of ADAPTERS.slice(1)) row(`in ${adapter}`, '', ...cells(mapped.flatMap((name) => details.get(`${adapter}/${name}`).mapping ?? [])))
print(`\nWithout a mapping: ${names.length - mapped.length} components.`)

print('\n### Fields, over the entries that exist\n\nNames with the fact, of all names of that kind in the adapter.\n')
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

print('\n### Not read\n')
head('Adapter', 'What', 'Where')
for (const adapter of ADAPTERS) {
  const where = new Map()
  for (const one of of(adapter)) for (const what of one.signatures.not_read) where.set(/^(exposed|props\.type)$/.test(what) ? what : 'names', [...(where.get(/^(exposed|props\.type)$/.test(what) ? what : 'names') ?? []), /^(exposed|props\.type)$/.test(what) ? one.name : `${one.name} \`${what}\``])
  for (const [what, list] of where) row(adapter, what, what === 'names' ? list.join(', ') : `${list.length} entries`)
}

const stored = `${report.join('\n')}\n`
print('\n### Sizes\n\nThe token estimate is bytes / 4, not a count by a tokenizer.\n')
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

print('\n### What the bytes of the details that exist are\n')
head('Block', 'Source', 'Bytes', 'Share')
const SOURCE = { contract: 'the contract, in the names of Vue', signatures: 'the source of the adapter', api: 'the source of the adapter', setup: 'the README of the package', mapping: 'written by hand, with quotes', states: 'the generator and the independent check', examples: 'the repository and the README files', example: 'the test of the package' }
const parts = new Map()
for (const one of details.values()) if (one.status !== 'missing') for (const [key, value] of Object.entries(one)) parts.set(SOURCE[key] ? key : 'the rest', (parts.get(SOURCE[key] ? key : 'the rest') ?? 0) + Buffer.byteLength(JSON.stringify(value)))
const whole = sum([...parts.values()])
for (const [key, size] of [...parts].sort((a, b) => b[1] - a[1])) row(key, SOURCE[key] ?? '', size, `${Math.round((100 * size) / whole)}%`)

const at = process.argv.indexOf('--file')
const file = at > 0 ? path.resolve(process.argv[at + 1]) : path.resolve(dir, '../REGISTRY-COVERAGE.md')
if (process.argv.includes('--write')) writeFileSync(file, stored)
else if (process.argv.includes('--check')) {
  const now = existsSync(file) ? readFileSync(file, 'utf8') : ''
  if (now === stored) console.log('The stored coverage report is up to date')
  else {
    const [was, is] = [now.split('\n'), stored.split('\n')]
    const line = is.findIndex((text, i) => text !== was[i])
    console.error(`${path.relative(process.cwd(), file)} is not the report of the stored registry, from line ${line < 0 ? is.length : line + 1}. Run: node scripts/registry-coverage.mjs --write`)
    process.exitCode = 1
  }
} else console.log(report.join('\n'))
