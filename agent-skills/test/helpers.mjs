// Projects for the tests. The adapter packages are small stand-ins with the files the script reads, so that no build is needed.
import { spawnSync } from 'node:child_process'
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { after } from 'node:test'
import { fileURLToPath } from 'node:url'

export const repo = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
export const script = join(repo, 'agent-skills/shared/scripts/element-lookup.mjs')
/** The registry of this repository (the newer format). */
export const current = join(repo, 'packages/contracts')
/** Files copied from the published `@ispa-tech/element-contracts` 2026.12.21: index.json only, nine components. */
export const published = join(repo, 'agent-skills/test/fixtures/registry-2026.12.21')
/** The number of that fixture. A project that has it installs the adapters of the same number, whatever the library is at now. */
export const publishedVersion = '2026.12.21'
export const version = JSON.parse(readFileSync(join(current, 'package.json'), 'utf8')).version

const scratch = mkdtempSync(join(tmpdir(), 'skill-lookup-'))
after(() => rmSync(scratch, { recursive: true, force: true }))
let projects = 0

const put = (root, path, text) => {
  mkdirSync(dirname(join(root, path)), { recursive: true })
  writeFileSync(join(root, path), text)
  return path
}

const DECLARATIONS = {
  vue: {
    'dist/index.d.ts': "export { IAlert, IButton, IChart, IDatePicker, IDrawer, IForm, IFormItem, IInput, IModal, ITable } from './components';\n",
    'dist/components/i-modal.vue.d.ts': 'declare const _default: { modelValue: boolean; confirmLoading: boolean };\n',
  },
  react: {
    'dist/index.d.ts': "export { IButton, IDatePicker, IDrawer, IFormItem, IInput, IModal, IPopconfirm, ISelect, ITable, type IModalProps } from './components';\n",
    'dist/components/i-modal.d.ts': 'export interface IModalProps {\n    open: boolean;\n    onOk?: () => void | Promise<unknown>;\n}\n',
  },
}

/** A project with the given adapters ({ vue: '2026.12.21' }), contracts (a folder, or none) and Blade from this repository. */
export function project({ adapters = {}, contracts = current, blade } = {}) {
  const root = join(scratch, `p${++projects}`)
  mkdirSync(join(root, 'node_modules/@ispa-tech'), { recursive: true })
  const dependencies = {}
  for (const [adapter, number] of Object.entries(adapters)) {
    const name = `@ispa-tech/element-${adapter}`
    dependencies[name] = number
    put(root, `node_modules/${name}/package.json`, JSON.stringify({ name, version: number }))
    for (const [path, text] of Object.entries(DECLARATIONS[adapter] ?? {})) put(root, `node_modules/${name}/${path}`, text)
  }
  if (contracts) symlinkSync(contracts, join(root, 'node_modules/@ispa-tech/element-contracts'), 'junction')
  put(root, 'package.json', JSON.stringify({ dependencies }))
  if (blade) {
    mkdirSync(join(root, 'vendor/ispa-tech'), { recursive: true })
    symlinkSync(join(repo, 'packages/blade'), join(root, 'vendor/ispa-tech/element-blade'), 'junction')
    put(root, 'composer.json', JSON.stringify({ require: { 'laravel/framework': '^12.0', 'ispa-tech/element-blade': '*' } }))
    put(root, 'composer.lock', JSON.stringify({ packages: [{ name: 'ispa-tech/element-blade', version: `v${blade}` }] }))
  }
  return root
}

/** A copy of the current contracts that a test may change. */
export function contractsCopy(change) {
  const dir = join(scratch, `c${++projects}`)
  for (const part of ['package.json', 'registry', 'components']) cpSync(join(current, part), join(dir, part), { recursive: true })
  change(dir)
  return dir
}

/** A registry from before verification states: the current one with the states of the named entries taken out. */
export const withoutStates = (...paths) => contractsCopy((dir) => {
  for (const path of paths) {
    const file = join(dir, 'registry', path)
    const { states, ...rest } = JSON.parse(readFileSync(file, 'utf8'))
    writeFileSync(file, JSON.stringify(rest))
  }
})

/** A node_modules folder that holds the packages of this repository as a project would have them after an install. */
export function builtModules() {
  const modules = join(scratch, `built${++projects}`, 'node_modules')
  mkdirSync(join(modules, '@ispa-tech'), { recursive: true })
  for (const name of ['contracts', 'vue', 'react']) symlinkSync(join(repo, 'packages', name), join(modules, '@ispa-tech', `element-${name}`), 'junction')
  return modules
}

export function lookup(root, ...args) {
  const env = { ...process.env }
  delete env.ISPA_ELEMENT_CONTRACTS
  const result = spawnSync(process.execPath, [script, ...args, '--root', root], { encoding: 'utf8', env })
  return { code: result.status, out: result.stdout, err: result.stderr }
}
export { put }
