import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { createRules, rewriteSource } from '../src/index.ts'
import { RULES } from './rules.ts'

const fixture = (name: string) => readFileSync(path.resolve(import.meta.dirname, 'fixtures', name), 'utf8')
const vue = (template: string, script = '') => `${script ? `<script setup>\n${script}\n</script>\n\n` : ''}<template>\n${template}\n</template>\n`
const run = (source: string, file = 'page.vue', only?: string[]) => rewriteSource(source, file, RULES, { only })

describe('rewrite: template', () => {
  it('maps props events and slots', () => {
    const { code, rewritten, report } = run(
      vue(`  <a-tag color="blue" :closable="canClose" bordered-x-skip class="mr-2" @close="remove"><template #icon><b /></template>Name</a-tag>`.replace(' bordered-x-skip', '')),
    )
    expect(code).toContain(`<i-tag variant="blue" :dismissible="canClose" class="mr-2" @dismiss="remove"><template #icon><b /></template>Name</i-tag>`)
    expect(rewritten).toBe(1)
    expect(report).toEqual([])
  })

  it('maps v-model arguments and kebab-case names', () => {
    const { code } = run(vue(`  <a-switch v-model:checked="on" checked-value="yes" :disabled="busy" @change="save" />`))
    expect(code).toContain(`<i-switch v-model="on" value-on="yes" :disabled="busy" @change="save" />`)
    const long = run(vue(`  <a-switch v-bind:checked="on" v-on:change="save" @update:checked="on = $event" />`)).code
    expect(long).toContain(`<i-switch v-bind:modelValue="on" v-on:change="save" @update:modelValue="on = $event" />`)
  })

  it('moves default content into the slot the contract names', () => {
    const { code } = run(vue(`  <a-empty description="Nothing">\n    <a-button>Add</a-button>\n  </a-empty>`))
    expect(code).toContain(`<i-empty title="Nothing"><template #action>\n    <a-button>Add</a-button>\n  </template></i-empty>`)
    // No content: nothing to wrap.
    expect(run(vue(`  <a-empty description="Nothing"></a-empty>`)).code).toContain(`<i-empty title="Nothing"></i-empty>`)
  })

  it('changes values through the table of the contract and adds the attributes it names', () => {
    const rules = createRules([
      { id: 'field', replaces: { antd: 'a-field', props: { value: 'modelValue', size: 'size', kind: 'type' }, values: { size: { small: 'xs', middle: 'base' } }, adds: { size: 'base' } } },
      { id: 'field', also_replaces: [{ antd: 'a-field-secret', props: { value: 'modelValue' }, adds: { type: 'password' } }] },
    ])
    const go = (template: string) => rewriteSource(vue(template), 'page.vue', rules)
    expect(go(`  <a-field v-model:value="x" size="small" />`).code).toContain(`<i-field v-model="x" size="xs" />`)
    // A value outside the table stays; a missing attribute is added with the contract's value.
    expect(go(`  <a-field size="lg" />`).code).toContain(`<i-field size="lg" />`)
    expect(go(`  <a-field v-model:value="x" />`).code).toContain(`<i-field size="base" v-model="x" />`)
    expect(go(`  <AField :size="dense ? 'small' : 'middle'" />`).code).toContain(`<IField :size="dense ? 'xs' : 'base'" />`)
    expect(go(`  <a-field :size="size" />`).report).toEqual([{ file: 'page.vue', line: 2, tag: 'a-field', reason: `bound "size": its value cannot be checked against the contract's value table` }])
    // '*' is the value for anything a table does not list.
    const strict = createRules([{ id: 'field', replaces: { antd: 'a-field', props: { kind: 'kind' }, values: { kind: { a: 'a', '*': 'other' } } } }])
    expect(rewriteSource(vue(`  <a-field kind="a" />\n  <a-field kind="zzz" />`), 'page.vue', strict).code).toContain(`<i-field kind="a" />\n  <i-field kind="other" />`)
    // A second antd tag of the same component, with an attribute of its own; not added when the page maps to it.
    expect(go(`  <a-field-secret v-model:value="x"></a-field-secret>`).code).toContain(`<i-field type="password" v-model="x"></i-field>`)
    expect(go(`  <a-field kind="text" />`).code).toContain(`<i-field size="base" type="text" />`)
  })

  it('leaves an element whose new tag meets a script setup binding of the same name', () => {
    // `iSwitch` in scope: Vue would render it for <i-switch>, calling the helper as a component.
    const source = vue(`  <a-switch v-model:checked="on" />\n  <a-tag color="blue">A</a-tag>`, `import { iSwitch } from '@/mixins'\niSwitch('saved')`)
    const { code, rewritten, report } = run(source)
    expect(code).toContain('<a-switch v-model:checked="on" />')
    expect(code).toContain('<i-tag variant="blue">A</i-tag>')
    expect(rewritten).toBe(1)
    expect(report).toEqual([{ file: 'page.vue', line: 7, tag: 'a-switch', reason: 'the script binds "iSwitch", which Vue would render for <i-switch>: rename the binding, then run again' }])
    // A member of another object, a longer name, an import under another name, or a plain <script> block is not that binding.
    for (const script of [`api.iSwitch()`, `const iSwitchboard = 1`, `import { iSwitch as notify } from '@/mixins'\nnotify('saved')`]) expect(run(vue(`  <a-switch />`, script)).report).toEqual([])
    expect(run(`<script>\nimport { iSwitch } from '@/mixins'\nexport default {}\n</script>\n<template>\n  <a-switch />\n</template>\n`).code).toContain('<i-switch />')
  })

  it('keeps formatting outside the rewritten element', () => {
    const source = fixture('tags.vue')
    const { code, rewritten } = run(source)
    expect(rewritten).toBe(1)
    // Only the lines of the tag changed; everything else is byte for byte the same.
    const before = source.split('\n')
    const after = code.split('\n')
    expect(after).toHaveLength(before.length)
    const changed = before.map((line, i) => (line === after[i] ? null : [line.trim(), after[i]!.trim()])).filter(Boolean)
    expect(changed).toEqual([
      ['<a-tag', '<i-tag'],
      ['color="blue"', 'variant="blue"'],
      [':closable="true"', ':dismissible="true"'],
      ['@close="remove(tag)"', '@dismiss="remove(tag)"'],
      ['</a-tag>', '</i-tag>'],
    ])
    expect(code).toContain(`const tags   = ref(['a', 'b'])   // odd spacing stays`)
    expect(code).toContain(`<a-button   type="primary">Untouched</a-button>`)
  })

  it('handles PascalCase and self-closing', () => {
    const { code, rewritten } = run(vue(`  <ATag color="red" />\n  <ATag :closable="true">Open</ATag>\n  <a-tag/>`))
    expect(code).toContain(`<ITag variant="red" />`)
    expect(code).toContain(`<ITag :dismissible="true">Open</ITag>`)
    expect(code).toContain(`<i-tag/>`)
    expect(rewritten).toBe(3)
    // A component that only starts with "A" is not an antd tag.
    expect(run(vue(`  <AppTag color="red" />`)).code).toContain(`<AppTag color="red" />`)
  })

  it('reports object v-bind', () => {
    const source = vue(`  <a-tag v-bind="tagProps" color="blue">Name</a-tag>`)
    const { code, rewritten, report } = run(source)
    expect(code).toBe(source)
    expect(rewritten).toBe(0)
    expect(report).toEqual([{ file: 'page.vue', line: 2, tag: 'a-tag', reason: 'object v-bind: the attributes cannot be checked' }])
  })

  it('reports unsupported prop', () => {
    const source = vue(`  <div>\n    <a-tag color="blue" :bordered="false">A</a-tag>\n    <a-tag size="large" @mouseenter="hint" @focus-change="x">B</a-tag>\n    <a-tag><template #extra>x</template></a-tag>\n  </div>`)
    const { code, rewritten, report } = run(source)
    // An element with a use that has no mapping is left exactly as it is.
    expect(code).toBe(source)
    expect(rewritten).toBe(0)
    expect(report).toEqual([
      { file: 'page.vue', line: 3, tag: 'a-tag', reason: 'unsupported prop "bordered" (listed in the contract)' },
      { file: 'page.vue', line: 4, tag: 'a-tag', reason: 'prop "size" has no mapping' },
      { file: 'page.vue', line: 4, tag: 'a-tag', reason: 'event "focusChange" has no mapping' },
      { file: 'page.vue', line: 5, tag: 'a-tag', reason: 'slot "extra" has no mapping' },
    ])
  })

  it('keeps attributes that every element takes, and rewrites nested antd elements on their own', () => {
    const { code, rewritten, report } = run(
      vue(`  <a-tag v-if="show" :key="id" ref="el" :class="cls" style="top: 0" data-id="1" aria-label="Tag" v-permission="'x'" :bordered="false">\n    <a-switch v-model:checked="on" />\n  </a-tag>`),
    )
    expect(rewritten).toBe(1)
    expect(report).toHaveLength(1)
    expect(code).toContain('<a-tag v-if="show"')
    expect(code).toContain('<i-switch v-model="on" />')
    const clean = run(vue(`  <a-tag v-if="show" :key="id" ref="el" :class="cls" style="top: 0" data-id="1" aria-label="Tag" v-permission="'x'" @click.stop="go">T</a-tag>`))
    expect(clean.report).toEqual([])
    expect(clean.code).toContain(`<i-tag v-if="show" :key="id" ref="el" :class="cls" style="top: 0" data-id="1" aria-label="Tag" v-permission="'x'" @click.stop="go">T</i-tag>`)
  })

  it('rewrites nested antd elements whose closing tags touch', () => {
    // On one line, the inner closing tag is followed at once by the outer one.
    const { code, rewritten, report } = run(vue(`  <a-tag color="blue"><a-switch v-model:checked="on"></a-switch></a-tag><a-tag>Next</a-tag>`))
    expect(report).toEqual([])
    expect(rewritten).toBe(3)
    expect(code).toContain(`<i-tag variant="blue"><i-switch v-model="on"></i-switch></i-tag><i-tag>Next</i-tag>`)
  })

  it('rewrites only the tags asked for', () => {
    const { code, rewritten } = run(vue(`  <a-tag color="blue">A</a-tag>\n  <a-switch v-model:checked="on" />`), 'page.vue', ['a-switch'])
    expect(rewritten).toBe(1)
    expect(code).toContain('<a-tag color="blue">A</a-tag>')
    expect(code).toContain('<i-switch v-model="on" />')
  })
})

describe('rewrite: imports', () => {
  it('rewrites message import and keeps others', () => {
    const script = `import { ref } from 'vue'\nimport { Button, message, Table } from 'ant-design-vue'\n\nmessage.success('Saved')`
    const { code, rewritten } = run(vue('  <div />', script))
    expect(code).toContain(`import { Button, Table } from 'ant-design-vue'\nimport { message } from '@ispa-tech/element-vue'\n`)
    expect(code).toContain(`message.success('Saved')`)
    expect(rewritten).toBe(1)

    // A plain script file, an alias, and an import that becomes empty.
    const js = run(`import { message as toast, notification } from 'ant-design-vue'\n\nexport const ok = () => toast.success('ok')\n`, 'notify.js')
    expect(js.code).toBe(`import { message as toast, notification } from '@ispa-tech/element-vue'\n\nexport const ok = () => toast.success('ok')\n`)

    // An element import that is already there takes the moved names.
    const merged = run(`import { IButton } from '@ispa-tech/element-vue'\nimport { message, Modal } from 'ant-design-vue'\nModal.destroyAll()\nmessage.info('x')\n`, 'a.ts')
    expect(merged.code).toBe(`import { IButton, message } from '@ispa-tech/element-vue'\nimport { Modal } from 'ant-design-vue'\nModal.destroyAll()\nmessage.info('x')\n`)
  })

  it('moves Modal when it is used for confirm only', () => {
    const { code } = run(`import { Modal, Form } from 'ant-design-vue'\n\nexport const ask = () => Modal.confirm({ title: 'Delete?' })\n`, 'ask.js')
    expect(code).toBe(`import { Form } from 'ant-design-vue'\nimport { Modal } from '@ispa-tech/element-vue'\n\nexport const ask = () => Modal.confirm({ title: 'Delete?' })\n`)
  })

  it('leaves Modal import when Modal is used beyond confirm', () => {
    const source = `import { Modal, message } from 'ant-design-vue'\n\nexport const ask = () => Modal.confirm({ title: 'Delete?' })\nexport const tell = () => Modal.destroyAll()\nmessage.info('x')\n`
    const { code, report } = run(source, 'ask.js')
    expect(code).toBe(`import { Modal } from 'ant-design-vue'\nimport { message } from '@ispa-tech/element-vue'\n\nexport const ask = () => Modal.confirm({ title: 'Delete?' })\nexport const tell = () => Modal.destroyAll()\nmessage.info('x')\n`)
    expect(report).toEqual([{ file: 'ask.js', line: 1, tag: 'Modal', reason: 'Modal is used beyond Modal.confirm (Modal.destroyAll); the import stays' }])
  })

  it('handles a multi-line import and leaves other packages alone', () => {
    const source = `import {\n    Button,\n    message,\n    Table,\n} from 'ant-design-vue'\nimport { message as other } from 'somewhere-else'\n`
    const { code } = run(source, 'a.js')
    expect(code).toBe(`import {\n    Button,\n    Table,\n} from 'ant-design-vue'\nimport { message } from '@ispa-tech/element-vue'\nimport { message as other } from 'somewhere-else'\n`)
  })
})
