import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { createRules, rewriteSource } from '../src/index.ts'
import { DEFAULT_MAPPINGS } from '../src/rules.ts'

// Real mappings of the package, read one by one: a mapping of another component in progress cannot break this file.
const mappings = JSON.parse(readFileSync(DEFAULT_MAPPINGS, 'utf8'))
const rules = createRules(['modal', 'drawer', 'button'].map((id) => ({ id, ...mappings[id] })))
const vue = (template: string) => `<template>\n${template}\n</template>\n`
const run = (template: string) => rewriteSource(vue(template), 'page.vue', rules)

describe('a-modal and a-drawer rewrite', () => {
  it('rewrites a-modal: v-model, footer, events, slots', () => {
    const { code, report } = run(
      `  <a-modal v-model:open="show" :title="t('rename')" :width="480" ok-text="Save" :cancel-text="t('back')" :confirm-loading="saving" :mask-closable="false" destroy-on-close centered :footer="null" :closable="!saving" :keyboard="false" wrap-class-name="x" :body-style="{ maxHeight: '70vh' }" @ok="save" @cancel="reset" @after-close="done">\n    <p>Body</p>\n  </a-modal>`,
    )
    expect(report).toEqual([])
    expect(code).toContain(
      `<i-modal v-model="show" :title="t('rename')" :width="480" ok-text="Save" :cancel-text="t('back')" :confirm-loading="saving" :mask-closable="false" destroy-on-close centered :footer="null" :closable="!saving" :keyboard="false" wrap-class-name="x" :body-style="{ maxHeight: '70vh' }" @ok="save" @cancel="reset" @after-close="done">`,
    )
    expect(code).toContain('</i-modal>')
    expect(run(`  <a-modal :open="show" @update:open="show = $event" />`).code).toContain(`<i-modal :modelValue="show" @update:modelValue="show = $event" />`)
    expect(run(`  <a-modal v-model:open="s"><template #title>T</template><template #footer><a-button @click="x">Close</a-button></template>Body</a-modal>`).code).toContain(
      `<i-modal v-model="s"><template #title>T</template><template #footer><i-button size="base" @click="x">Close</i-button></template>Body</i-modal>`,
    )
  })

  it('okType value table: known types stay, an unknown one becomes default, data literals survive', () => {
    const cases: Array<[string, string]> = [
      [`<a-modal ok-type="danger" />`, `<i-modal ok-type="danger" />`],
      [`<a-modal ok-type="primary" />`, `<i-modal ok-type="primary" />`],
      // ant-design renders a type it does not know as its default button: so does the codemod ('*').
      [`<a-modal ok-type="warning" />`, `<i-modal ok-type="default" />`],
      [`<a-modal :ok-type="risky ? 'danger' : 'primary'" />`, `<i-modal :ok-type="risky ? 'danger' : 'primary'" />`],
      [`<a-modal :ok-type="level === 'high' ? 'danger' : 'ghost'" />`, `<i-modal :ok-type="level === 'high' ? 'danger' : 'default'" />`],
    ]
    for (const [before, after] of cases) {
      const { code, report } = run(`  ${before}`)
      expect(report, before).toEqual([])
      expect(code, before).toContain(after)
    }
    // A type held in a variable cannot be read: the modal is left for a person.
    expect(run(`  <a-modal :ok-type="kind" />`).report.map((row) => row.reason)).toEqual([`bound "okType": its value cannot be checked against the contract's value table`])
  })

  it('reports what a-modal has that the element does not', () => {
    // ant-design 4.2.6 never fires close on a-modal, so the page's handler is dead code: reported, not moved.
    expect(run(`  <a-modal v-model:open="s" @close="x" />`).report.map((row) => row.reason)).toEqual(['unsupported event "close" (listed in the contract)'])
    expect(run(`  <a-modal v-model:open="s" :cancel-button-props="{ danger: true }" />`).report.map((row) => row.reason)).toEqual(['unsupported prop "cancelButtonProps" (listed in the contract)'])
    expect(run(`  <a-modal v-model:open="s" :z-index="5" />`).report.map((row) => row.reason)).toEqual(['unsupported prop "zIndex" (listed in the contract)'])
  })

  it('maps a-modal fullscreen', () => {
    const { code, report } = run(`  <a-modal v-model:open="s" fullscreen />`)
    expect(report).toEqual([])
    expect(code).toContain('<i-modal v-model="s" fullscreen />')
  })

  it('rewrites a-drawer: v-model, placement, close, slots', () => {
    const { code, report } = run(
      `  <a-drawer v-model:open="show" :title="t('edit')" :width="480" placement="left" destroy-on-close :mask-closable="false" :keyboard="false" :closable="false" :body-style="{ padding: 0 }" @close="reset" @after-open-change="seen">\n    <template #extra><a-button size="small">Help</a-button></template>\n    <template #footer>F</template>\n    Body\n  </a-drawer>`,
    )
    expect(report).toEqual([])
    expect(code).toContain(
      `<i-drawer v-model="show" :title="t('edit')" :width="480" placement="left" destroy-on-close :mask-closable="false" :keyboard="false" :closable="false" :body-style="{ padding: 0 }" @close="reset" @after-open-change="seen">`,
    )
    expect(code).toContain(`<template #extra><i-button size="xs">Help</i-button></template>`)
    expect(code).toContain('</i-drawer>')
    expect(run(`  <a-drawer :open="x" height="300" placement="bottom" @update:open="x = $event" />`).code).toContain(`<i-drawer :modelValue="x" height="300" placement="bottom" @update:modelValue="x = $event" />`)
  })

  it('reports what a-drawer has that the element does not', () => {
    expect(run(`  <a-drawer v-model:open="s" :z-index="1" />`).report.map((row) => row.reason)).toEqual(['unsupported prop "zIndex" (listed in the contract)'])
  })

  it('maps the a-drawer header, mask, wrapper styles and root class', () => {
    const { code, report } = run(`  <a-drawer v-model:open="s" :header-style="{ padding: 0 }" :mask-style="{ opacity: 0 }" :content-wrapper-style="{ width: '50%' }" root-class-name="r" />`)
    expect(report).toEqual([])
    expect(code).toContain(`<i-drawer v-model="s" :header-style="{ padding: 0 }" :mask-style="{ opacity: 0 }" :content-wrapper-style="{ width: '50%' }" root-class-name="r" />`)
  })
})
