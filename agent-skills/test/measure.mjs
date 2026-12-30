#!/usr/bin/env node
// Measures what the lookup script prints, in bytes, over every component of every adapter, and what it reads of the registry.
//   node agent-skills/test/measure.mjs [--script <element-lookup.mjs>] [--contracts <folder>] [--json]
// Needs the adapter packages built (`types` reads them). With another --script the same questions are put to an older version.
import fs from 'node:fs'
import { syncBuiltinESMExports } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const repo = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const option = (name) => { const at = process.argv.indexOf(`--${name}`); return at < 0 ? undefined : process.argv[at + 1] }
const script = resolve(option('script') ?? join(repo, 'agent-skills/shared/scripts/element-lookup.mjs'))
const contracts = resolve(option('contracts') ?? join(repo, 'packages/contracts'))
const asJson = process.argv.includes('--json')
const ADAPTERS = ['vue', 'react', 'svelte', 'html', 'astro', 'blade']
const version = JSON.parse(fs.readFileSync(join(contracts, 'package.json'), 'utf8')).version

/** The commands that are asked of every component. `component` stands for its name. */
const PER_COMPONENT = {
  'show': ['show', 'component'],
  'show --compact': ['show', 'component', '--compact'],
  ...Object.fromEntries(['props', 'events', 'slots', 'methods', 'types', 'examples'].map((g) => [`show --only ${g}`, ['show', 'component', '--only', g]])),
  'show --contract': ['show', 'component', '--contract'],
  'show --notes': ['show', 'component', '--notes'],
  'show --example': ['show', 'component', '--example'],
  'types': ['types', 'component'],
}
const SINGLE = { adapters: ['adapters'], setup: ['setup'], list: ['list'] }

const scratch = fs.mkdtempSync(join(tmpdir(), 'skill-measure-'))
process.on('exit', () => fs.rmSync(scratch, { recursive: true, force: true }))
const roots = Object.fromEntries(ADAPTERS.map((adapter) => {
  const root = join(scratch, adapter)
  fs.mkdirSync(join(root, 'node_modules/@ispa-tech'), { recursive: true })
  fs.symlinkSync(contracts, join(root, 'node_modules/@ispa-tech/element-contracts'), 'junction')
  fs.writeFileSync(join(root, 'package.json'), '{}')
  if (adapter === 'blade') {
    fs.mkdirSync(join(root, 'vendor/ispa-tech'), { recursive: true })
    fs.symlinkSync(join(repo, 'packages/blade'), join(root, 'vendor/ispa-tech/element-blade'), 'junction')
    fs.writeFileSync(join(root, 'composer.json'), '{}')
    fs.writeFileSync(join(root, 'composer.lock'), JSON.stringify({ packages: [{ name: 'ispa-tech/element-blade', version }] }))
  } else fs.symlinkSync(join(repo, 'packages', adapter), join(root, `node_modules/@ispa-tech/element-${adapter}`), 'junction')
  return [adapter, root]
}))

// The script imports `node:fs` by name, so the builtin itself has to count.
let read = []
const readFileSync = fs.readFileSync
fs.readFileSync = (file, ...rest) => { const data = readFileSync(file, ...rest); read.push([String(file), Buffer.byteLength(data)]); return data }
syncBuiltinESMExports()

// Loading the script runs it once: with no arguments it prints its help, which is not wanted here.
const args = process.argv
const write = process.stdout.write
process.argv = args.slice(0, 2)
process.stdout.write = () => true
const { run } = await import(pathToFileURL(script).href)
process.stdout.write = write
process.argv = args

const ask = (adapter, command) => {
  read = []
  let text
  let failed = false
  try { ({ text } = run([...command, '--root', roots[adapter], '--adapter', adapter])) } catch (error) { text = error.message; failed = true }
  const registry = read.filter(([file]) => /element-contracts[\\/]registry[\\/]/.test(file))
  return { adapter, bytes: Buffer.byteLength(text) + 1, failed, lists: registry.filter(([file]) => /(catalog|index)\.json$/.test(file)).length,
    others: registry.filter(([file]) => !file.includes(`${join('registry', adapter)}`) && !/(catalog|index|lookup)\.json$/.test(file)).length, registryBytes: registry.reduce((sum, [, n]) => sum + n, 0) }
}
const at = (sorted, q) => sorted[Math.min(sorted.length - 1, Math.ceil(q * sorted.length) - 1)]
const summary = (answers) => {
  const bytes = answers.filter((a) => !a.failed).map((a) => a.bytes).sort((a, b) => a - b)
  if (!bytes.length) return { answers: 0, refused: answers.length }
  return { answers: bytes.length, refused: answers.length - bytes.length, median: at(bytes, 0.5), p95: at(bytes, 0.95), max: bytes.at(-1), total: bytes.reduce((a, b) => a + b, 0),
    listReads: answers.reduce((n, a) => n + a.lists, 0), otherAdapterReads: answers.reduce((n, a) => n + a.others, 0), registryRead: at(answers.map((a) => a.registryBytes).sort((a, b) => a - b), 0.5) }
}

// The first question of the trial of 2026.12.22: ten components of the Vue adapter. A version that takes several names answers in one command.
const TEN = 'table switch checkbox button modal form form-item input input-number alert'.split(' ')
const several = run([]).text.includes('show <component...>')

const status = (adapter, name) => JSON.parse(readFileSync(join(contracts, 'registry', adapter, `${name}.json`), 'utf8')).status
const names = Object.fromEntries(ADAPTERS.map((adapter) => [adapter, fs.readdirSync(join(contracts, 'registry', adapter)).map((f) => f.slice(0, -5))]))
const has = Object.fromEntries(ADAPTERS.map((adapter) => [adapter, names[adapter].filter((name) => status(adapter, name) !== 'missing')]))
const result = { script, contracts: version, commands: {}, showByAdapter: {} }
for (const [title, command] of Object.entries(PER_COMPONENT)) {
  const answers = ADAPTERS.flatMap((adapter) => has[adapter].map((name) => ask(adapter, command.map((c) => (c === 'component' ? name : c)))))
  result.commands[title] = summary(answers)
  if (title === 'show' || title === 'show --compact') for (const adapter of ADAPTERS) (result.showByAdapter[adapter] ??= {})[title] = summary(answers.filter((a) => a.adapter === adapter))
}
result.commands['show (missing in the adapter)'] = summary(ADAPTERS.flatMap((adapter) => names[adapter].filter((n) => !has[adapter].includes(n)).map((name) => ask(adapter, ['show', name]))))
for (const [title, command] of Object.entries(SINGLE)) result.commands[title] = summary(ADAPTERS.map((adapter) => ask(adapter, command)))

for (const option of [[], ['--compact']]) {
  const answers = several ? [ask('vue', ['show', ...TEN, ...option])] : TEN.map((name) => ask('vue', ['show', name, ...option]))
  result.commands[`ten components${option.length ? ' --compact' : ''}, in all`] = summary([{ ...answers[0], bytes: answers.reduce((n, a) => n + a.bytes, 0) }])
}

if (asJson) console.log(JSON.stringify(result, null, 1))
else {
  console.log(`contracts ${version}, script ${script}`)
  console.log('| Command | Answers | Median | p95 | Largest | Reads of catalog or index | Reads of another adapter |\n| --- | --- | --- | --- | --- | --- | --- |')
  for (const [title, s] of Object.entries(result.commands)) console.log(s.answers ? `| \`${title}\` | ${s.answers} | ${s.median} | ${s.p95} | ${s.max} | ${s.listReads} | ${s.otherAdapterReads} |` : `| \`${title}\` | refused | | | | | |`)
  for (const [adapter, by] of Object.entries(result.showByAdapter)) console.log(`${adapter}: ${Object.entries(by).map(([t, s]) => `${t} median ${s.median}, p95 ${s.p95}`).join('; ')}`)
}
