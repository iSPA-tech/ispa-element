#!/usr/bin/env node
// Checks the stored component registry against the packages as npm would get them. Needs `pnpm build` first.
//
//   node scripts/registry-verify.mjs [--write] [--keep <folder>]
//
// The packages are packed and unpacked into a temporary folder; the tests of plain HTML and Alpine run once with a recorder of their events;
// scripts/registry-import-check.mjs checks the import lines. Then scripts/lib/registry-verifier.mjs compares, and is given one fault of each
// known kind to prove that it would see it. What was compared and fits is in packages/contracts/registry-verified.json, from which the
// registry takes the state `verified`. `--write` stores that file; without it a difference fails.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, globSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { collect, METHODS, MUTATIONS, selfTest, verify } from './lib/registry-verifier.mjs'

const root = path.resolve(import.meta.dirname, '..')
const write = process.argv.includes('--write')
const kept = process.argv.includes('--keep') ? path.resolve(process.argv[process.argv.indexOf('--keep') + 1]) : undefined
const folder = kept ?? mkdtempSync(path.join(realpathSync(tmpdir()), 'registry-verify-'))
const stored = path.join(root, 'packages/contracts/registry-verified.json')
const run = (command, args, options = {}) => execFileSync(command, args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 26, ...options })
const started = Date.now()
const step = (text) => console.log(`${String(Math.round((Date.now() - started) / 1000)).padStart(3)} s  ${text}`)

try {
  const scope = path.join(folder, 'node_modules/@ispa-tech')
  mkdirSync(scope, { recursive: true })
  for (const name of ['tokens', 'core', 'css', 'html', 'vue', 'react', 'svelte', 'astro', 'contracts']) {
    // The contracts package writes its manifest first, and pnpm prints that before the JSON.
    const said = run('pnpm', ['pack', '--json', '--pack-destination', folder], { cwd: path.join(root, 'packages', name) })
    const { filename } = JSON.parse(said.slice(said.search(/^\{/m)))
    const target = path.join(scope, `element-${name}`)
    mkdirSync(target, { recursive: true })
    run('tar', ['-xzf', path.resolve(folder, filename), '-C', target, '--strip-components=1'])
    rmSync(path.resolve(folder, filename))
  }
  // What the packages ask for, as this repository has it: nothing is downloaded.
  for (const [name, from] of Object.entries({ vue: 'vue', dayjs: 'vue', react: 'react', 'react-dom': 'react', '@types/react': 'react', '@types/react-dom': 'react', svelte: 'svelte', astro: 'astro' })) {
    const link = path.join(folder, 'node_modules', name)
    mkdirSync(path.dirname(link), { recursive: true })
    if (!existsSync(link)) symlinkSync(realpathSync(path.join(root, 'packages', from, 'node_modules', name)), link)
  }
  step('packed')
  step(run(process.execPath, ['scripts/registry-import-check.mjs', folder]).trim().split('\n').join('\n       '))

  const log = path.join(folder, 'events.jsonl')
  run('pnpm', ['exec', 'vitest', 'run', '--config', 'scripts/verify/events.config.mjs'], { env: { ...process.env, ISPA_EVENTS: log } })
  const recorded = [...new Set(readFileSync(log, 'utf8').trim().split('\n'))].map((line) => JSON.parse(line))
  step(`${recorded.length} different events recorded`)

  const registry = path.join(scope, 'element-contracts/registry')
  const details = Object.fromEntries(globSync('*/*.json', { cwd: registry }).sort().map((file) => [file.replace('.json', ''), JSON.parse(readFileSync(path.join(registry, file), 'utf8'))]))
  const evidence = collect(folder, recorded, details)
  const { failures, verified } = verify(details, evidence)
  for (const one of failures) console.error(one)
  const missed = selfTest(details, evidence)
  for (const one of missed) console.error(`not caught: ${one}`)
  step(`${failures.length} failure(s); ${Object.keys(MUTATIONS).length - missed.length} of ${Object.keys(MUTATIONS).length} planted faults caught`)

  // The facts that a state stands for, so that it ends when one of them changes. The generator makes the same hash of its own facts.
  const facts = { props: (one) => one.api.props, events: (one) => one.api.events, slots: (one) => one.api.slots, methods: (one) => Object.keys(one.signatures.exposed ?? {}), import: (one) => [one.import, one.use, one.styles ?? null] }
  const hash = (value) => createHash('sha256').update(JSON.stringify(value)).digest('hex').slice(0, 8)
  const entries = Object.fromEntries(Object.keys(verified).sort().map((where) => [where, Object.fromEntries(Object.keys(facts).filter((group) => verified[where][group]).map((group) => [group, `${verified[where][group]}:${hash(facts[group](details[where]))}`]))]))
  const text = `{\n "schema": 1,\n "methods": ${JSON.stringify(METHODS, null, 1).replaceAll('\n', '\n ')},\n "entries": {\n${Object.entries(entries).map(([where, groups]) => `  ${JSON.stringify(where)}: ${JSON.stringify(groups)}`).join(',\n')}\n }\n}\n`
  const groups = Object.values(entries).flatMap(Object.keys)
  step(`verified: ${['props', 'events', 'slots', 'methods', 'import'].map((group) => `${group} ${groups.filter((one) => one === group).length}`).join(', ')}`)
  if (failures.length || missed.length) process.exitCode = 1
  else if (write) writeFileSync(stored, text)
  else if (!existsSync(stored) || readFileSync(stored, 'utf8') !== text) {
    console.error('packages/contracts/registry-verified.json is not what was verified now: run `pnpm registry:verify --write`, then `pnpm registry`')
    process.exitCode = 1
  }
} finally {
  if (!kept) rmSync(folder, { recursive: true, force: true })
}
