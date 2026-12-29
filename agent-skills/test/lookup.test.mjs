// Against the packages of an installed release when ISPA_TEST_NODE_MODULES names its node_modules folder, else against the repository's own.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { after, test } from 'node:test'
import { fileURLToPath } from 'node:url'

const repo = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const script = join(repo, 'agent-skills/shared/scripts/element-lookup.mjs')
const released = process.env.ISPA_TEST_NODE_MODULES
const packageDir = (name) => released ? join(resolve(released), `@ispa-tech/element-${name}`) : join(repo, 'packages', name)
const version = JSON.parse(readFileSync(join(packageDir('contracts'), 'package.json'), 'utf8')).version
const scratch = mkdtempSync(join(tmpdir(), 'skill-lookup-'))
after(() => rmSync(scratch, { recursive: true, force: true }))

function project(name, adapters, { blade = false } = {}) {
  const root = join(scratch, name)
  mkdirSync(join(root, 'node_modules/@ispa-tech'), { recursive: true })
  const dependencies = {}
  for (const adapter of adapters) {
    if (adapter !== 'contracts') dependencies[`@ispa-tech/element-${adapter}`] = version
    symlinkSync(packageDir(adapter), join(root, `node_modules/@ispa-tech/element-${adapter}`), 'dir')
  }
  writeFileSync(join(root, 'package.json'), JSON.stringify({ dependencies }))
  if (blade) {
    mkdirSync(join(root, 'vendor/ispa-tech'), { recursive: true })
    symlinkSync(join(repo, 'packages/blade'), join(root, 'vendor/ispa-tech/element-blade'), 'dir')
    writeFileSync(join(root, 'composer.json'), JSON.stringify({ require: { 'laravel/framework': '^12.0', 'ispa-tech/element-blade': '*' } }))
    writeFileSync(join(root, 'composer.lock'), JSON.stringify({ packages: [{ name: 'ispa-tech/element-blade', version: `v${version}` }] }))
  }
  return root
}

function lookup(root, ...args) {
  const env = { ...process.env }
  delete env.ISPA_ELEMENT_CONTRACTS
  const result = spawnSync(process.execPath, [script, ...args, '--root', root], { encoding: 'utf8', env })
  return { code: result.status, out: result.stdout, err: result.stderr }
}
const file = (root, name, text) => { writeFileSync(join(root, name), text); return name }

const vue = project('vue', ['contracts', 'vue'])
const react = project('react', ['contracts', 'react'])
const blade = project('blade', ['contracts'], { blade: true })
const built = existsSync(join(packageDir('react'), 'dist/index.d.ts')) && existsSync(join(packageDir('vue'), 'dist/index.d.ts'))
const needsBuild = { skip: !built && 'the adapter packages are not built' }

test('adapters reports the installed adapter, its number and the registry', () => {
  const { code, out } = lookup(vue, 'adapters')
  assert.equal(code, 0)
  assert.ok(out.includes(`@ispa-tech/element-vue ${version}`))
  assert.ok(out.includes(`contracts: ${version}`))
  assert.match(out, /registry: \d+ components; contracts: \d+ components/)
  assert.ok(!out.includes('WARNING'))
})

test('adapters reads the Blade number from composer.lock', () => {
  assert.ok(lookup(blade, 'adapters').out.includes(`ispa-tech/element-blade ${version}`))
})

test('without contracts it prints how to install the matching number', () => {
  const root = project('bare', ['vue'])
  assert.ok(lookup(root, 'adapters').out.includes(`@ispa-tech/element-contracts@${version}`))
  const shown = lookup(root, 'show', 'button')
  assert.equal(shown.code, 2)
  assert.match(shown.err, /is not installed/)
  assert.equal(lookup(root, 'show', 'button', '--contracts', packageDir('contracts')).code, 0)
})

test('a contracts number that differs from the adapter is warned about', () => {
  const root = project('old', ['contracts'])
  mkdirSync(join(root, 'node_modules/@ispa-tech/element-vue'))
  writeFileSync(join(root, 'node_modules/@ispa-tech/element-vue/package.json'), JSON.stringify({ version: '2026.01.01' }))
  assert.match(lookup(root, 'show', 'button').out, /WARNING: vue 2026\.01\.01/)
})

test('list is an index of one line per component and finds contract-only ones', () => {
  const { out } = lookup(vue, 'list')
  assert.match(out, /^form \[available\] /m)
  assert.ok(out.length < 30_000)
  assert.match(lookup(vue, 'list', '--grep', 'drawer').out, /drawer/)
})

test('show prints the names of one adapter and what it lacks', () => {
  const inVue = lookup(vue, 'show', 'IForm').out
  assert.match(inVue, /layout: string = "horizontal" \[horizontal\|vertical\|inline\]/)
  assert.match(inVue, /@finish-failed/)
  assert.match(inVue, /--notes/)
  assert.match(lookup(react, 'show', 'table').out, /NO react NAME .*: props .*rowClassName/)
  const modal = lookup(blade, 'show', 'x-ispa::modal').out
  assert.match(modal, /ok-form/)
  assert.match(modal, /x-on:ispa-ok/)
})

test('show is much smaller than the detail file and the contract', () => {
  const size = (path) => readFileSync(join(packageDir('contracts'), path)).length
  const shown = lookup(vue, 'show', 'modal').out.length
  assert.ok(shown < size('registry/vue/modal.json') / 2, String(shown))
  assert.ok(shown < size('components/modal.md') / 3, String(shown))
})

test('show says that React has no form, and where to look for a component without an entry', () => {
  assert.match(lookup(react, 'show', 'form').out, /not available on react/)
  const missing = lookup(react, 'show', 'no-such-thing')
  assert.equal(missing.code, 2)
  assert.match(missing.err, /no component/)
})

test('contract prints the front matter without the blocks on looks', () => {
  const { out } = lookup(vue, 'contract', 'drawer')
  assert.match(out, /placement: \{ type: string/)
  assert.ok(!out.includes('motion:'))
})

test('types reads the Blade view of any component', () => {
  const { out, code } = lookup(blade, 'types', 'drawer')
  assert.equal(code, 0)
  assert.match(out, /@props\(\[[\s\S]*'placement'/)
})

test('types reads the declarations of the installed package', needsBuild, () => {
  assert.match(lookup(react, 'types', 'modal').out, /onOk\?: \(\) => void \| Promise<unknown>/)
  assert.match(lookup(vue, 'types', 'form-item').out, /validateStatus/)
})

test('check reports invented Vue names, values, events and slots', () => {
  const name = file(vue, 'Bad.vue', `<script setup lang="ts">
const x = useState<Order>(a < b)
</script>
<template>
  <!-- <IButton bogus> -->
  <IModal v-model="open" :confirm-loading="busy" @ok="save" @on-close="x">
    <IButton type="primary" variant="nonsense" html-type="submit">Save</IButton>
    <template #header>x</template>
  </IModal>
  <IDrawer position="left" />
  <IAlert type="error" message="x" />
</template>
`)
  const { out, code } = lookup(vue, 'check', name)
  assert.equal(code, 1)
  for (const part of ['emits no "onClose"', 'type="primary"', 'variant="nonsense"', 'no prop "html-type"', 'no slot "header"', 'no prop "position"']) assert.ok(out.includes(part), `${part}\n${out}`)
  assert.match(out, /WARN <IAlert> "type" is deprecated; use variant/)
  assert.equal(out.split('\n').filter((l) => / ERROR /.test(l)).length, 6, out)
})

test('check accepts correct Vue markup', () => {
  const name = file(vue, 'Good.vue', `<template>
  <IForm :model="model" :rules="rules" novalidate @finish="save" @finish-failed="failed" @submit.prevent>
    <IFormItem label="Email" name="email" :rules="[{ validator: (r, v) => v > 0 }]">
      <IInput v-model="model.email" type="email" autocomplete="email" allow-clear><template #prefix>@</template></IInput>
    </IFormItem>
    <i-button native-type="submit" variant="primary" class="w-full" data-test="x" aria-label="Save" :loading="saving" @click="x">Save</i-button>
  </IForm>
</template>
`)
  const { out, code } = lookup(vue, 'check', name)
  assert.equal(code, 0, out)
  assert.match(out, /0 findings/)
})

test('check reports contract names that React does not have', () => {
  const name = file(react, 'Bad.tsx', `import { IModal, IInput, IForm } from '@ispa-tech/element-react'
export const X = () => (
  <IModal open={open} confirmLoading={busy} onOk={async () => { await save() }} onClose={close} title={<b>a</b>}>
    <IInput name="a" value={v} onChange={(e) => set(e.target.value)} {...rest} />
  </IModal>
)
`)
  const { out, code } = lookup(react, 'check', name)
  assert.equal(code, 1)
  assert.match(out, /"confirmLoading" is a contract \(Vue\) name/)
  if (built) assert.match(out, /does not export "IForm"/)
  assert.ok(!/IInput/.test(out), out)
})

test('check reads Blade tags against the registry and the installed views', () => {
  const name = file(blade, 'bad.blade.php', `{{-- <x-ispa::nothing /> --}}
<x-ispa::modal id="e" title="Edit" ok-form="f" x-on:ispa-ok="save()" x-on:ispa-saved="x" :destroy-on-close="true">
  <x-ispa::form action="{{ route('a', ['id' => 1]) }}" method="post" :model="$m" @class(['a' => $x > 1])>
    <x-ispa::form-item label="Name" name="name" html-for="name"><x-ispa::input id="name" name="name" :value="old('name')" v-model="x" /></x-ispa::form-item>
    <x-ispa::drawer place="left" placement="left" />
    <x-ispa::magic />
  </x-ispa::form>
</x-ispa::modal>
`)
  const { out, code } = lookup(blade, 'check', name)
  assert.equal(code, 1)
  for (const part of ['no "ispa-saved" event', '":destroy-on-close" is a contract', '":model"', 'no prop "v-model"', 'no prop "place"', '<x-ispa::magic> is not a component']) assert.ok(out.includes(part), `${part}\n${out}`)
  assert.equal(out.split('\n').filter((l) => / ERROR /.test(l)).length, 6, out)
})

test('a wrong command and a missing file end with code 2', () => {
  assert.equal(lookup(vue, 'nothing').code, 2)
  assert.equal(lookup(vue, 'check', 'none.vue').code, 2)
  assert.equal(lookup(vue, 'show', 'button', '--adapter', 'angular').code, 2)
})

test('check reads the ispa- classes and tags of plain HTML', { skip: !existsSync(join(packageDir('html'), 'dist/element.css')) && 'element-html is not built or installed' }, () => {
  const root = project('html', ['contracts', 'html'])
  const name = file(root, 'page.html', `<ispa-dialog><dialog class="ispa-modal ispa-modal--top mine"></dialog></ispa-dialog>
<ispa-magic></ispa-magic>
<button class="ispa-button ispa-button--primry">Save</button>
<div class="ispa-buton"></div>
`)
  const { out, code } = lookup(root, 'check', name)
  assert.equal(code, 1)
  assert.match(out, /:3 WARN class "ispa-button--primry"/)
  assert.match(out, /:4 ERROR class "ispa-buton"/)
  assert.match(out, /:2 WARN <ispa-magic>/)
  assert.equal(out.split('\n').filter((l) => / (ERROR|WARN) /.test(l)).length, 4, out)
})
