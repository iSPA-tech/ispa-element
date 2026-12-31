// No control, name, value, default or note of the playground is invented: each one is in the component registry.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import { definitions, type Definition } from '../src/definitions.ts'
import { problems } from '../src/registry-check.ts'

const contracts = path.resolve(import.meta.dirname, '../../../packages/contracts')
const entryOf = (framework: string, id: string) => JSON.parse(readFileSync(path.join(contracts, 'registry', framework, `${id}.json`), 'utf8'))
const contractOf = (id: string) => readFileSync(path.join(contracts, 'components', `${id}.md`), 'utf8')
const check = (list: readonly Definition[]) => problems(list, entryOf, contractOf)

test('the definitions say what the registry says', () => assert.deepEqual(check(definitions), []))

test('the check sees an invented prop, value, default and note', () => {
  const button = definitions.find((one) => one.id === 'button')!
  const control = { id: 'variant', values: ['default', 'primary'], in: { vue: { name: 'variant' }, react: { name: 'variant' }, blade: { name: 'variant' } } }
  const broken = (change: object) => check([{ ...button, controls: [{ ...control, ...change }] }]).join('\n')
  assert.equal(broken({}), '')
  assert.match(broken({ in: { ...control.in, react: { name: 'look' } } }), /there is no prop look/)
  assert.match(broken({ values: ['default', 'neon'] }), /no value neon/)
  assert.match(broken({ values: ['default', 'purple'] }), /in react, variant: purple is not supported/)
  assert.match(broken({ values: ['primary'] }), /the default primary/)
  assert.match(broken({ in: { ...control.in, react: { absent: true } } }), /does not list it as missing/)
  assert.match(broken({ in: { ...control.in, react: { name: 'variant', note: 'Something else.' } } }), /the note is not/)
})
