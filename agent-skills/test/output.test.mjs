// What an answer costs and what it may leave out: nothing is printed twice, and what is left out is named.
import assert from 'node:assert/strict'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { contractsCopy, current, lookup, project, put, version } from './helpers.mjs'

const ok = (root, ...args) => {
  const result = lookup(root, ...args)
  assert.equal(result.code, 0, result.err + result.out)
  return result.out
}
const ADAPTERS = ['vue', 'react', 'svelte', 'html', 'astro', 'blade']
const roots = Object.fromEntries(ADAPTERS.map((a) => [a, a === 'blade' ? project({ blade: version }) : project({ adapters: { [a]: version } })]))
const detail = (adapter, name) => JSON.parse(readFileSync(join(current, 'registry', adapter, `${name}.json`), 'utf8'))

test('a known component is answered from its own file: no list, no other adapter, no other component', () => {
  const contracts = contractsCopy((dir) => {
    for (const path of ['catalog.json', 'index.json', 'lookup.json']) writeFileSync(join(dir, 'registry', path), 'not json')
    for (const adapter of ADAPTERS) for (const file of readdirSync(join(dir, 'registry', adapter)))
      if (adapter !== 'react' || file !== 'table.json') writeFileSync(join(dir, 'registry', adapter, file), 'not json')
  })
  const root = project({ adapters: { react: version }, contracts })
  put(root, 'a.tsx', "import { ITable } from '@ispa-tech/element-react'\nexport const A = () => <ITable columns={[]} />\n")
  for (const args of [['show', 'table'], ['show', 'ITable', '--compact'], ['show', 'table', '--prop', 'columns'], ['show', 'table', '--contract'], ['type', 'ITableColumn', 'table'], ['contract', 'table']]) ok(root, ...args)
})

test('the contract is never printed as the API of another adapter without its label', () => {
  for (const adapter of ['react', 'svelte', 'html', 'astro', 'blade']) {
    for (const args of [['show', 'modal', '--contract'], ['show', 'modal', '--section', 'props'], ['contract', 'modal'], ['contract', 'modal', '--body']])
      assert.match(ok(roots[adapter], ...args), new RegExp(`Vue-style API shared by all adapters; NOT the declarations of ${adapter}`), args.join(' '))
    // The props that are printed are those of the adapter's own list.
    const own = ok(roots[adapter], 'show', 'modal', '--compact').match(/^props(?: \(\w+\))?: (.*)$/m)?.[1] ?? ''
    if (own && !own.startsWith('none')) assert.deepEqual(own.split(/ (?=[a-zA-Z-]+(?:[*=]|$| ))/).map((p) => p.replace(/[*=].*/, '')).length, detail(adapter, 'modal').api.props.length, own)
  }
})

test('compact output says what it left out and how to get it', () => {
  const out = ok(roots.vue, 'show', 'button', '--compact')
  assert.match(out, /^left out by --compact: .*types of the props.*allowed values of variant, shape, size.*keys.*deprecations.*--contract/m)
  assert.match(out, /value aliases/)
  const table = ok(roots.react, 'show', 'table', '--compact')
  assert.match(table, /^types not printed: IPaginationProps, ITableColumn, .*`type <Name>`/m)
  // The full answer has nothing to confess.
  assert.ok(!ok(roots.vue, 'show', 'button').includes('left out by'))
})

test('compact output keeps every warning word', () => {
  for (const adapter of ADAPTERS) for (const file of readdirSync(join(current, 'registry', adapter))) {
    const d = detail(adapter, file.slice(0, -5))
    if (!['select', 'modal', 'date-picker', 'code-block', 'table', 'form', 'chart', 'button'].includes(d.name)) continue
    const full = ok(roots[adapter], 'show', d.name)
    const compact = ok(roots[adapter], 'show', d.name, '--compact')
    for (const word of ['MISSING', 'UNVERIFIED', 'UNSUPPORTED', 'NOT ESTABLISHED', 'READ FIRST', 'UNKNOWN', `NO ${adapter} NAME`, '(extracted)', '(partial)', 'native handlers'])
      assert.equal(compact.includes(word), full.includes(word), `${adapter} ${d.name} ${word}\n${full}\n---\n${compact}`)
    for (const name of [...(d.api?.props ?? []), ...(d.api?.events ?? []), ...(d.api?.slots ?? []), ...Object.keys(d.signatures?.exposed ?? {})])
      assert.ok(compact.replace(/-/g, '').toLowerCase().includes(name.replace(/-/g, '').toLowerCase()), `${adapter} ${d.name}: ${name}`)
  }
})

test('several components in one command: shared guidance once, and one unknown name does not hide the others', () => {
  const out = ok(roots.react, 'show', 'input', 'select', 'modal')
  for (const name of ['input', 'select', 'modal']) assert.match(out, new RegExp(`^${name} \\(react\\) available`, 'm'))
  assert.equal(out.match(/^extracted = /gm).length, 1)
  assert.ok(out.length < ['input', 'select', 'modal'].reduce((n, name) => n + ok(roots.react, 'show', name).length, 0))
  const mixed = lookup(roots.react, 'show', 'input', 'no-such-thing')
  assert.equal(mixed.code, 2)
  assert.match(mixed.out, /^input \(react\)/m)
  assert.match(mixed.out, /no component "no-such-thing"/)
  const warned = project({ adapters: { vue: '2026.11.1' } })
  assert.equal(ok(warned, 'show', 'modal', 'modal').match(/WARNING/g).length, 1)
})

test('--example and --notes print what was asked, not the API again', () => {
  const example = ok(roots.vue, 'show', 'form', '--example')
  assert.match(example, /^tested example/m)
  assert.ok(!/^props|^events|^slots/m.test(example), example)
  const notes = ok(roots.vue, 'show', 'form', '--notes')
  assert.match(notes, /^ {2}note: /m)
  assert.ok(!/^props|^slots/m.test(notes), notes)
  assert.match(ok(roots.vue, 'show', 'form', '--notes', '--only', 'events'), /^events: @finish[\s\S]*^ {2}note: /m)
})

test('each group has its own query', () => {
  for (const group of ['props', 'events', 'slots', 'methods', 'types', 'examples']) {
    const out = ok(roots.vue, 'show', 'table', '--only', group)
    assert.match(out, new RegExp({ examples: '^more: --example|^tested' }[group] ?? `^${group}`, 'm'))
    for (const other of ['props', 'events', 'slots', 'methods']) if (other !== group) assert.ok(!new RegExp(`^${other}[ :(]`, 'm').test(out), `${group}: ${out}`)
  }
})

test('small answers that readers of a real project missed', () => {
  // Found while the library management example was written.
  assert.match(lookup(roots.vue, 'show', 'autocomplete').err, /close names: auto-complete/)
  assert.match(ok(roots.vue, 'show', 'select', '--notes'), /no behavior notes for this component/)
  put(roots.vue, 'cols.vue', '<script setup>\nimport { IStatStrip } from "@ispa-tech/element-vue"\n</script>\n<template><IStatStrip :cols="4" /></template>\n')
  // The stand-in package does not export it, which is another line; the value itself is no question.
  assert.doesNotMatch(lookup(roots.vue, 'check', 'cols.vue').out, /computed value/)
  const manifest = join(roots.vue, 'node_modules/@ispa-tech/element-vue/package.json')
  writeFileSync(manifest, JSON.stringify({ ...JSON.parse(readFileSync(manifest, 'utf8')), peerDependenciesMeta: { dayjs: { optional: true } } }))
  assert.match(ok(roots.vue, 'setup'), /dayjs@\S+ \(optional\), vue@>=3\.5(,|$)/m)
  put(roots.blade, 'page.blade.php', '<x-ispa::strings />\n')
  assert.match(ok(roots.blade, 'check', 'page.blade.php'), /<x-ispa::strings> is a view of the installed package/)
})
