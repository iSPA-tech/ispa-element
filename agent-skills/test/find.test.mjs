// The search by need. The queries were written before the keywords; the held-out ones are reported as they come out and guide nothing.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { rank, vocabulary } from '../shared/scripts/find.mjs'
import { contractsCopy, current, lookup, project, published, publishedVersion, repo, version } from './helpers.mjs'

const read = (path) => JSON.parse(readFileSync(join(repo, path), 'utf8'))
const data = read('agent-skills/shared/data/needs.json')
const { tuned, heldOut } = read('agent-skills/test/fixtures/find/queries.json')
const catalog = read('packages/contracts/registry/catalog.json')
const inAdapters = Object.fromEntries(Object.values(catalog.groups).flatMap((g) => Object.entries(g).map(([name, e]) => [name, e.in.split(' ')])))
const ADAPTERS = ['vue', 'react', 'svelte', 'html', 'astro', 'blade']
/** How many of the held-out queries were right on the first run (GOAL-v4.2-AGENT-SKILLS.md). */
const REPORTED = 46
const roots = Object.fromEntries(ADAPTERS.map((a) => [a, a === 'blade' ? project({ blade: version }) : project({ adapters: { [a]: version } })]))

const ask = (query, adapter, root = roots[adapter]) => {
  const { code, out, err } = lookup(root, 'find', query, '--adapter', adapter)
  assert.equal(code, 0, err)
  const block = (head) => [...(out.match(new RegExp(`^(?:${head})[^\n]*\n((?:  .*\n?)+)`, 'm'))?.[1] ?? '').matchAll(/^ {2}([a-z][a-z-]*)[: ]/gm)].map((m) => m[1])
  return { out, fits: block('fits:|several fit'), near: block('also near|NOTHING FITS WELL'), absent: block('NOT IN '), related: out.match(/^related: (.*)$/m)?.[1].split(', ') ?? [] }
}

/** Whether an answer is what the query asks for. The reason when it is not. */
function verdict(x) {
  const a = ask(x.query, x.adapter)
  if (x.kind === 'positive') return x.first.includes(a.fits[0]) ? null : `first is ${a.fits[0] ?? 'nothing'}`
  if (x.kind === 'ambiguous') { const all = [...a.fits, ...a.near, ...a.related]; const no = x.all.filter((n) => !all.includes(n)); return no.length ? `does not name ${no}` : null }
  if (x.kind === 'negative') return a.fits.length ? `says that ${a.fits} fits` : null
  if (x.kind === 'composed') return a.out.includes('NO COMPONENT') && x.from.every((n) => a.out.match(/build it from: (.*)/)?.[1].includes(n)) ? null : 'is not composed'
  if (!a.absent.includes(x.absent)) return `does not say that ${x.absent} is absent`
  const line = a.out.split('\n').find((l) => l.startsWith(`  ${x.absent}:`))
  return x.instead.every((n) => line.includes(n) || a.fits.includes(n)) ? null : `names no ${x.instead}: ${line}`
}

for (const x of tuned) test(`${x.kind}: "${x.query}" on ${x.adapter}`, () => assert.equal(verdict(x), null, ask(x.query, x.adapter).out))

test('held-out queries: the result is measured, and may not fall below what was reported', (t) => {
  const wrong = heldOut.map((x) => [x, verdict(x)]).filter(([, why]) => why)
  const kinds = [...new Set(heldOut.map((x) => x.kind))].map((kind) => { const all = heldOut.filter((x) => x.kind === kind).length; return `${kind} ${all - wrong.filter(([x]) => x.kind === kind).length}/${all}` })
  t.diagnostic(`held-out: ${heldOut.length - wrong.length}/${heldOut.length} (${kinds.join(', ')})`)
  for (const [x, why] of wrong) t.diagnostic(`${x.kind} "${x.query}" on ${x.adapter}: ${why}`)
  assert.ok(heldOut.length - wrong.length >= REPORTED, wrong.map(([x, why]) => `${x.query}: ${why}`).join('\n'))
})

test('every keyword record, relation, substitute and composition names a real component', () => {
  assert.deepEqual(Object.keys(data.components).sort(), Object.keys(inAdapters).sort())
  for (const [name, c] of Object.entries(data.components)) {
    assert.ok(c.en.length && c.vi.length, name)
    for (const other of [...(c.related ?? []), ...(c.instead ?? []).flatMap((i) => i.components)]) assert.ok(inAdapters[other] && other !== name, `${name} -> ${other}`)
    // A substitute that exists nowhere the component is missing would never be printed.
    for (const alt of c.instead ?? []) assert.ok(ADAPTERS.some((a) => !inAdapters[name].includes(a) && alt.components.every((o) => inAdapters[o].includes(a))), `${name}: ${alt.how}`)
  }
  for (const need of data.none) for (const name of need.components) assert.ok(inAdapters[name], `${need.id} -> ${name}`)
})

test('each component is found by its own name, and each phrase finds its component', () => {
  const vocab = vocabulary(data, Object.keys(inAdapters).map((name) => ({ name })))
  for (const [name, c] of Object.entries(data.components)) for (const phrase of [name, ...c.en, ...c.vi]) {
    const { fits } = rank(phrase, vocab)
    assert.ok(fits.some((f) => f.name === name), `"${phrase}" does not find ${name}: ${fits.map((f) => f.name)}`)
  }
})

test('nothing that the adapter lacks is ever offered as usable', () => {
  for (const adapter of ['react', 'blade']) for (const name of Object.keys(inAdapters).filter((n) => !inAdapters[n].includes(adapter))) {
    const { out, fits, near, related } = ask(name, adapter)
    for (const offered of [...fits, ...near, ...related]) assert.ok(inAdapters[offered].includes(adapter), `${name} on ${adapter}: ${offered}\n${out}`)
    for (const line of out.split('\n').filter((l) => l.includes(': instead '))) for (const m of line.matchAll(/(?:instead|or) ([a-z-]+(?: \+ [a-z-]+)*) \(/g)) for (const c of m[1].split(' + ')) assert.ok(inAdapters[c]?.includes(adapter), `${name} on ${adapter}: ${c}`)
  }
})

test('one question has one answer, with accents, without them and with the other spelling of a tone', () => {
  assert.equal(ask('xác nhận xóa', 'react').out, ask('xác nhận xóa', 'react').out)
  assert.deepEqual(ask('xác nhận xoá', 'react').fits, ask('xác nhận xóa', 'react').fits)
  assert.deepEqual(ask('xac nhan xoa', 'react').fits, ask('xác nhận xóa', 'react').fits)
  assert.deepEqual(ask('XÁC NHẬN XÓA'.normalize('NFD'), 'react').fits, ask('xác nhận xóa', 'react').fits)
})

test('a function of the adapter is named where the component is missing', () => {
  assert.match(ask('confirm from code', 'blade').out, /confirm: no component, but blade has \$ispaConfirm/)
})

test('words that nobody knows are said', () => {
  assert.match(ask('waterfall chart', 'vue').out, /NOTHING FITS WELL; closest \(no component knows "waterfall"\)/)
  assert.match(ask('zzz qqq', 'vue').out, /NOTHING FITS: no component is known/)
})

test('keywords and capabilities that a registry brings are searched too', () => {
  const contracts = contractsCopy((dir) => {
    const file = join(dir, 'registry/catalog.json')
    const c = JSON.parse(readFileSync(file, 'utf8'))
    c.groups.Feedback.drawer.capabilities = ['quux panel']
    writeFileSync(file, JSON.stringify(c))
  })
  assert.equal(ask('quux panel', 'vue', project({ adapters: { vue: version }, contracts })).fits[0], 'drawer')
})

test('an older registry, no registry and another version: availability is proven or unknown', () => {
  const old = ask('choose date range', 'vue', project({ adapters: { vue: publishedVersion }, contracts: published }))
  assert.match(old.out, /range-picker.*whether vue has it is unknown here|NOTHING FITS/)
  const none = project({ adapters: { react: version }, contracts: null })
  assert.match(ask('dialog', 'react', none).out, /modal/)
  assert.match(ask('dialog', 'react', project({ adapters: { react: '2026.11.1' } })).out, /WARNING: react 2026\.11\.1/)
})
