// Every recorded mistake: its evidence is still in the source, `check` finds the wrong example under its id, and the right one is clean.
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { pathToFileURL } from 'node:url'
import { lookup, project, put, repo, version } from './helpers.mjs'

const { mistakes } = JSON.parse(readFileSync(join(repo, 'agent-skills/shared/data/mistakes.json'), 'utf8'))
const catalog = JSON.parse(readFileSync(join(repo, 'packages/contracts/registry/catalog.json'), 'utf8'))
const names = new Set(Object.values(catalog.groups).flatMap((g) => Object.keys(g)))
const ADAPTERS = ['vue', 'react', 'svelte', 'html', 'astro', 'blade']

const projectFor = (files) => {
  const first = Object.keys(files)[0]
  const adapter = first.endsWith('.blade.php') ? 'blade' : { vue: 'vue', tsx: 'react', svelte: 'svelte', html: 'html' }[first.split('.').pop()]
  const root = adapter === 'blade' ? project({ blade: version }) : project({ adapters: { [adapter]: version } })
  for (const [path, text] of Object.entries(files)) put(root, path, text)
  return [root, first]
}

test('each record has every field, a real component and a unique id', () => {
  assert.equal(new Set(mistakes.map((m) => m.id)).size, mistakes.length)
  for (const m of mistakes) {
    assert.match(m.id, /^[a-z][a-z-]+$/)
    assert.ok(m.adapters.length && m.adapters.every((a) => ADAPTERS.includes(a)), m.id)
    assert.ok(m.component === null || names.has(m.component), m.id)
    for (const field of ['description', 'wrong', 'right', 'detection', 'evidence']) assert.ok(m[field], `${m.id} ${field}`)
    assert.ok(['error', 'warning', 'suggestion'].includes(m.severity) && ['high', 'medium', 'low'].includes(m.confidence), m.id)
    assert.ok(m.detection.by === 'run' ? m.detection.note : ['ERROR', 'WARN', 'SUGGESTION', 'UNKNOWN'].includes(m.detection.level), m.id)
    // What is not sure is never reported as an error.
    if (m.detection.level === 'ERROR') assert.equal(m.confidence, 'high', m.id)
  }
})

test('the evidence of each record is still in the source', () => {
  for (const m of mistakes) for (const { file, text } of m.evidence.filter((e) => e.file))
    assert.ok(existsSync(join(repo, file)) && readFileSync(join(repo, file), 'utf8').includes(text), `${m.id}: ${file} has no "${text}"`)
})

for (const m of mistakes.filter((m) => m.detection.by === 'check')) test(`${m.id}: found in the wrong example, not in the right one`, () => {
  const [bad, file] = projectFor(m.wrong)
  const wrong = lookup(bad, 'check', file)
  assert.match(wrong.out, new RegExp(`(?:^|:\\d+|project) ${m.detection.level} .*\\[${m.id}\\]$`, 'm'), wrong.out + wrong.err)
  assert.equal(wrong.code, m.detection.level === 'ERROR' ? 1 : 0)
  const [good, same] = projectFor(m.right)
  const right = lookup(good, 'check', same)
  assert.doesNotMatch(right.out, / (?:ERROR|WARN|SUGGESTION) |\[[a-z-]+\]$/m, right.out)
})

test('rules that only a run can tell: the validator of the library agrees with the records', async (t) => {
  const core = join(repo, 'packages/core/dist/index.js')
  if (!existsSync(core)) return process.env.CI ? assert.fail('packages/core is not built') : t.skip('packages/core is not built')
  const { validateValue } = await import(pathToFileURL(core).href)
  const errors = async (value, rules) => (await validateValue(value, rules, { label: 'Field' })).errors
  for (const { id, run } of mistakes.filter((m) => m.run)) {
    assert.deepEqual(await errors(run.value, run.right), [], id)
    // The wrong rules refuse a good value, or let a bad one pass.
    if (run.refused) { assert.deepEqual(await errors(run.refused, run.wrong), [], id); assert.ok((await errors(run.refused, run.right)).length, id) }
    else assert.ok((await errors(run.value, run.wrong)).length, id)
  }
})

test('mistakes: a list for a component and adapter, and one record by its id', () => {
  const root = project({ adapters: { react: version } })
  const { out } = lookup(root, 'mistakes', 'modal')
  assert.match(out, /^react-dialog-never-closes \(modal\): /m)
  assert.ok(!out.includes('rule-validator-value') && !out.includes('IModal open={open}'), out)
  assert.match(lookup(root, 'mistakes', 'react-dialog-never-closes').out, /wrong, src\/A\.tsx:[\s\S]*right, src\/A\.tsx:[\s\S]*onClose=\{/)
  assert.equal(lookup(root, 'mistakes', 'no-such').code, 2)
})
