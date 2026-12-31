// The code that the playground shows builds. (Blade: the build renders every combination from the code itself, scripts/render.php.)
// tests/e2e/pairs.spec.ts then compares what the code and the preview draw.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import { codeOf, combinations, definitions, keyOf, propsOf, read, write } from '../src/definitions.ts'
import { cases, writeCases } from './cases.ts'

const root = path.resolve(import.meta.dirname, '..')
const folder = path.join(root, 'tests/generated')

test('the code passes the type check, prop names included', () => {
  const count = writeCases(folder)
  writeFileSync(
    path.join(folder, 'tsconfig.json'),
    JSON.stringify({
      extends: '../../tsconfig.json',
      // The native attributes that the examples give to a component are listed, as the guide "Check prop names in Vue" says.
      vueCompilerOptions: { strictTemplates: false, checkUnknownProps: true, htmlAttributes: ['aria-*', 'id'] },
      include: ['*.vue', '*.tsx', '../../src/env.d.ts'],
      exclude: [],
    }),
  )
  const run = () => execFileSync('npx', ['--no-install', 'vue-tsc', '--noEmit', '-p', folder], { cwd: root, encoding: 'utf8', stdio: 'pipe' })
  try {
    run()
  } catch (error) {
    assert.fail((error as { stdout: string }).stdout)
  }
  // The check is awake: a prop that does not exist stops it.
  writeFileSync(path.join(folder, 'wrong.vue'), codeOf(definitions[0], 'vue', { glow: true }).replace(' glow', ' glows'))
  assert.throws(run, /./)
  rmSync(path.join(folder, 'wrong.vue'))
  console.log(`${count} files`)
})

test('Blade has a prepared example for every combination, and none has a random id', () => {
  for (const definition of definitions) {
    const pages = JSON.parse(readFileSync(path.join(root, 'src/generated/blade', `${definition.id}.json`), 'utf8'))
    for (const values of [...combinations(definition), ...cases(definition, 'blade')]) assert.ok(pages[keyOf(definition, values)], `${definition.id}: ${keyOf(definition, values)}`)
    assert.doesNotMatch(JSON.stringify(pages), /-[0-9a-f]{6}-\d+/)
  }
})

test('an address gives known values only, and comes back the same', () => {
  const query = (text: string) => read(new URLSearchParams(text))
  const odd = query('component=<script>&framework=angular&variant=javascript:alert(1)&size=huge&disabled=1&theme=pink&onclick=x')
  assert.equal(odd.component.id, 'button')
  assert.equal(odd.framework, 'vue')
  assert.equal(odd.theme, null)
  assert.deepEqual(odd.values, { variant: 'default', size: 'base', disabled: false, loading: false, glow: false })
  assert.equal(query('component=constructor').component.id, 'button')
  for (const definition of definitions) {
    for (const values of cases(definition, 'vue')) {
      const state = { component: definition, framework: 'react' as const, values, theme: 'dark' as const }
      const again = read(write(state))
      assert.equal(again.component, definition)
      assert.deepEqual(propsOf(definition, 'vue', again.values), propsOf(definition, 'vue', values))
      assert.equal(write(again).toString(), write(state).toString())
    }
  }
})

test('a value that a framework does not have is not written into its code', () => {
  const button = definitions[0]
  assert.doesNotMatch(codeOf(button, 'react', { variant: 'solid-green', glow: true }), /solid-green|glow/)
  assert.match(codeOf(button, 'vue', { variant: 'solid-green', glow: true }), /<IButton variant="solid-green" glow>/)
})
