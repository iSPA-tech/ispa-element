// Named types: none may disappear without a word, and each one named in an answer can be read with the command beside it.
import assert from 'node:assert/strict'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { contractsCopy, current, lookup, project, published, publishedVersion, put, version } from './helpers.mjs'

const ok = (root, ...args) => {
  const result = lookup(root, ...args)
  assert.equal(result.code, 0, result.err + result.out)
  return result.out
}

/** A Vue project whose registry entry of the form has these props and types and nothing else that names a type. */
const withTypes = (props, types, adapters = { vue: version }) => project({ adapters, contracts: contractsCopy((dir) => {
  const file = join(dir, 'registry/vue/form.json')
  const d = JSON.parse(readFileSync(file, 'utf8'))
  d.api.props = Object.keys(props)
  d.signatures = { props: Object.fromEntries(Object.entries(props).map(([name, type]) => [name, { type }])), types }
  writeFileSync(file, JSON.stringify(d))
}) })

const union = (length) => { const text = "'a' | '".padEnd(length - 1, 'b') + "'"; assert.equal(text.length, length); return text }

test('a type of 199 or 200 characters is printed, one of 201 is named with the reason and the command', () => {
  const root = withTypes({ a: 'Short', b: 'Edge', c: 'Long' }, { Short: union(199), Edge: union(200), Long: union(201) })
  const out = ok(root, 'show', 'form')
  assert.ok(out.includes(`  Short = ${union(199)}`) && out.includes(`  Edge = ${union(200)}`), out)
  assert.ok(!out.includes(union(201)), out)
  assert.match(out, /^types not printed \(over 200 characters; print one with `type <Name> form`\): Long \(201 characters\)$/m)
  assert.ok(ok(root, 'type', 'Long').includes(`Long = ${union(201)}`))
})

const vue = project({ adapters: { vue: version } })

test('the real FormRule: show names it, and three ways print it', () => {
  assert.match(ok(vue, 'show', 'form'), /^types not printed .*FormRule \(\d+ characters\)/m)
  assert.match(ok(vue, 'show', 'form', '--compact'), /^types not printed: .*FormRule.* \(`type <Name>`\)$/m)
  for (const args of [['show', 'form', '--prop', 'rules'], ['type', 'FormRule'], ['type', 'FormRule', 'form'], ['show', 'form', '--only', 'types']]) {
    const out = ok(vue, ...args, '--adapter', 'vue')
    assert.match(out, /^ {2}FormRule = Omit<RuleItem, 'validator' \| 'message'> & \{.*value: unknown/m, args.join(' '))
  }
  // The registry does not hold what FormRule is built on: that is said, not skipped.
  assert.match(ok(vue, 'type', 'FormRule'), /^not in the registry: RuleItem/m)
})

test('every named type that a line of `show` uses is printed or named, for every component and adapter', () => {
  const adapters = ['vue', 'react', 'svelte', 'astro', 'blade']
  const roots = Object.fromEntries(adapters.map((a) => [a, a === 'blade' ? project({ blade: version }) : project({ adapters: { [a]: version } })]))
  for (const adapter of adapters) for (const file of readdirSync(join(current, 'registry', adapter))) {
    const d = JSON.parse(readFileSync(join(current, 'registry', adapter, file), 'utf8'))
    const long = Object.entries(d.signatures?.types ?? {}).filter(([, text]) => text.length > 200).map(([name]) => name.replace(/<.*/, ''))
    if (!long.length) continue
    const out = ok(roots[adapter], 'show', d.name)
    const named = out.match(/^types not printed .*$/gm)?.join() ?? ''
    for (const name of long) if (new RegExp(`\\b${name}\\b`).test(out)) assert.ok(new RegExp(`\\b${name} \\(\\d+`).test(named), `${adapter} ${d.name} ${name}\n${out}`)
  }
})

test('a generic type is found by its name without the parameter', () => {
  const react = project({ adapters: { react: version } })
  assert.match(ok(react, 'show', 'table'), /^types not printed .*ITableColumn \(\d+ characters\)/m)
  assert.match(ok(react, 'show', 'table'), /^ {2}RowKey<T> = /m)
  const out = ok(react, 'type', 'ITableColumn')
  assert.match(out, /^ {2}ITableColumn<Row> = \{/m)
  assert.match(out, /^ {2}NameSegment = string \| number$/m)
  assert.equal(ok(react, 'type', 'ITableColumn<Order>'), out)
})

test('unions and nested callbacks are followed to the types they name', () => {
  const root = withTypes({ on: 'Handler | null' }, {
    Handler: '(event: Outer, done: (result: Inner | undefined, retry: (reason: Reason) => void) => void) => void',
    Outer: "{ kind: 'NotAType'; /** Also NotThis. */ at: number }", Inner: 'Reason | string', Reason: "'a' | 'b'", NotAType: 'never', NotThis: 'never', Unused: 'string',
  })
  const out = ok(root, 'show', 'form', '--prop', 'on')
  for (const name of ['Handler', 'Outer', 'Inner', 'Reason']) assert.match(out, new RegExp(`^ {2}${name} = `, 'm'))
  // A name in a string or a comment is not a reference.
  assert.ok(!/NotAType =|NotThis =|Unused/.test(out), out)
})

test('recursive types are printed once', () => {
  const root = withTypes({ tree: 'Node[]' }, { Node: '{ children?: Node[]; owner?: Owner }', Owner: '{ nodes: Node[] }' })
  const out = ok(root, 'show', 'form', '--prop', 'tree')
  assert.equal(out.match(/^ {2}Node = /gm).length, 1)
  assert.equal(out.match(/^ {2}Owner = /gm).length, 1)
})

test('the budget cuts whole types and says which, and --all lifts it', () => {
  const types = Object.fromEntries(Array.from({ length: 12 }, (_, i) => [`T${i}`, `{ a: '${'x'.repeat(700)}'; next: T${i + 1} }`]))
  const root = withTypes({ a: 'T0' }, types)
  const out = ok(root, 'show', 'form', '--prop', 'a')
  assert.ok(out.length < 5000, String(out.length))
  assert.match(out, /^cut at 4000 characters \(--all prints everything\): T5 \(\d+ characters\)/m)
  assert.match(out, /`type <Name> form`/)
  assert.match(ok(root, 'show', 'form', '--prop', 'a', '--all'), /^ {2}T11 = /m)
  // One type that is larger than the budget is still what was asked for.
  assert.match(ok(withTypes({ a: 'Big' }, { Big: union(6000) }), 'type', 'Big'), /^ {2}Big = /m)
})

test('one name with several meanings asks for the component', () => {
  const contracts = contractsCopy((dir) => {
    for (const [name, text] of [['form', 'string'], ['input', 'number']]) {
      const file = join(dir, `registry/vue/${name}.json`)
      const d = JSON.parse(readFileSync(file, 'utf8'))
      d.signatures.types = { ...d.signatures.types, Twice: text }
      writeFileSync(file, JSON.stringify(d))
    }
  })
  const root = project({ adapters: { vue: version }, contracts })
  const out = ok(root, 'type', 'Twice')
  assert.match(out, /^Twice has 2 meanings/m)
  assert.match(out, /^of form:\n {2}Twice = string$/m)
  assert.match(out, /^of input:\n {2}Twice = number$/m)
  assert.ok(!ok(root, 'type', 'Twice', 'input').includes('string'))
})

test('importing: the installed package proves it, without one the registry says it, and an old registry leaves it unknown', () => {
  const root = project({ adapters: { vue: version } })
  const index = 'node_modules/@ispa-tech/element-vue/dist/index.d.ts'
  put(root, index, "export * from './components/index';\nexport { type FormLayout } from './form';\n")
  put(root, 'node_modules/@ispa-tech/element-vue/dist/components/index.d.ts', "export { default as IForm } from './i-form.vue';\n")
  assert.match(ok(root, 'type', 'FormRule'), /^CANNOT BE IMPORTED: @ispa-tech\/element-vue .* does not export FormRule\./m)
  assert.match(ok(root, 'type', 'FormRule'), /InstanceType<typeof IForm>\['\$props'\]\['rules'\]/)
  assert.match(ok(root, 'type', 'FormLayout'), /^import type \{ FormLayout \} from '@ispa-tech\/element-vue'$/m)
  // A re-export of another package cannot be followed for sure.
  put(root, index, "export * from 'elsewhere';\n")
  const listed = /^import: the vue package of the registry's version (exports it|does NOT export it); not checked against an installed package\.$/m
  assert.match(ok(root, 'type', 'FormRule'), listed)
  assert.match(ok(project({ adapters: {} }), 'type', 'FormRule', '--adapter', 'vue'), listed)
  const older = contractsCopy((dir) => {
    const file = join(dir, 'registry/vue/form.json')
    const detail = JSON.parse(readFileSync(file, 'utf8'))
    delete detail.signatures.importable
    writeFileSync(file, JSON.stringify(detail))
  })
  assert.match(ok(project({ adapters: {}, contracts: older }), 'type', 'FormRule', '--adapter', 'vue'), /^import: unknown/m)
})

test('a type that no registry has is read from the installed declarations, else it is unknown', () => {
  const root = project({ adapters: { vue: publishedVersion }, contracts: published })
  const no = lookup(root, 'type', 'FormRule')
  assert.equal(no.code, 2)
  assert.match(no.err, /FormRule: unknown.*registry of 2026\.12\.21 has no types/)
  put(root, 'node_modules/@ispa-tech/element-core/package.json', '{"version":"2026.12.21"}')
  put(root, 'node_modules/@ispa-tech/element-core/dist/validate.d.ts', "import { type RuleItem } from 'async-validator';\n/** One rule. */\nexport type FormRule = Omit<RuleItem, 'validator'> & {\n    validator?: (rule: FormRule, value: unknown) => unknown;\n};\nexport interface Other {\n    a: { b: string };\n}\n")
  const out = ok(root, 'type', 'FormRule')
  assert.match(out, /validate\.d\.ts\nexport type FormRule = Omit<RuleItem, 'validator'> & \{\n {4}validator\?: \(rule: FormRule, value: unknown\) => unknown;\n\};/)
  assert.ok(!out.includes('interface Other'))
  assert.match(out, /RuleItem \(from async-validator\)/)
  assert.match(ok(root, 'type', 'Other'), /a: \{ b: string \};\n\}/)
  assert.match(ok(root, 'show', 'form', '--prop', 'rules'), /no types in this registry: `types form` is exact/)
})

test('another version: a type is taken from the installed package, never from the other registry', () => {
  const root = project({ adapters: { vue: '2026.11.1' } })
  const { code, out, err } = lookup(root, 'type', 'FormRule')
  assert.equal(code, 2, out)
  assert.match(err, /WARNING: vue 2026\.11\.1/)
  assert.match(err, /FormRule: unknown/)
})

test('pnpm: the library packages are found beside the adapter, not only at the top of the project', () => {
  const root = project({ adapters: { vue: publishedVersion }, contracts: published })
  put(root, 'node_modules/@ispa-tech/element-vue/node_modules/@ispa-tech/element-core/package.json', '{"version":"2026.12.21"}')
  put(root, 'node_modules/@ispa-tech/element-vue/node_modules/@ispa-tech/element-core/dist/index.d.ts', "import { type RuleItem } from 'async-validator';\nexport type FormRule = RuleItem;\n")
  assert.match(ok(root, 'type', 'FormRule'), /export type FormRule = RuleItem;/)
  const elsewhere = lookup(root, 'type', 'RuleItem')
  assert.equal(elsewhere.code, 2)
  assert.match(elsewhere.err, /RuleItem: a type of async-validator, not of the library/)
})

test('--prop with the name of an event, slot or method says what it is and prints it', () => {
  assert.match(ok(vue, 'show', 'form', '--prop', 'finish-failed'), /^finish-failed is an event, not a prop: @finish-failed: \(info: ValidateErrorInfo\) => void\n {2}ValidateErrorInfo = .*\n {2}ErrorField = /m)
  assert.match(ok(vue, 'show', 'form', '--prop', 'validate'), /^validate is a method, not a prop: validate: \(names\?/m)
  assert.match(ok(vue, 'show', 'table', '--prop', 'bodyCell'), /^bodyCell is a slot, not a prop/m)
})
