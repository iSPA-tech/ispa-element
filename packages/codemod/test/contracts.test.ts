import { describe, expect, it } from 'vitest'
import { loadRules, rewriteSource } from '../src/index.ts'

// These run on the real contracts of the package, so a contract change that breaks a rewrite shows up here.
const rules = loadRules()
const vue = (template: string) => `<template>\n${template}\n</template>\n`
const run = (template: string) => rewriteSource(vue(template), 'page.vue', rules)

describe('rewrite with the real contracts', () => {
  it('rewrites a-switch checked binding', () => {
    const { code, report } = run(`  <a-switch v-model:checked="form.active" :checked-value="1" :un-checked-value="0" checked-children="On" un-checked-children="Off" :disabled="busy" size="small" :loading="saving" @change="save" />`)
    expect(report).toEqual([])
    expect(code).toContain(`<i-switch v-model="form.active" :value-on="1" :value-off="0" text-on="On" text-off="Off" :disabled="busy" size="small" :loading="saving" @toggle="save" />`)
    expect(run(`  <a-switch :checked="on" @update:checked="on = $event" />`).code).toContain(`<i-switch :modelValue="on" @update:modelValue="on = $event" />`)
  })

  it('rewrites a-alert closable', () => {
    const { code, report } = run(`  <a-alert type="error" show-icon closable :message="error" description="Check the connection." @close="error = ''">\n    <template #action><a-button size="small">Retry</a-button></template>\n  </a-alert>`)
    expect(report).toEqual([])
    expect(code).toContain(`<i-alert variant="error" show-icon dismissible :message="error" description="Check the connection." @close="error = ''">`)
    expect(code).toContain(`<template #action><a-button size="small">Retry</a-button></template>\n  </i-alert>`)
    // The ant-design slots: message is the heading, description the body.
    expect(run(`  <a-alert type="info"><template #message>Heading</template><template #description>Body</template></a-alert>`).code).toContain(
      `<i-alert variant="info"><template #title>Heading</template><template #default>Body</template></i-alert>`,
    )
    // A banner alert has no twin: left as it is and reported.
    const banner = run(`  <a-alert banner message="Maintenance tonight" />`)
    expect(banner.code).toContain('<a-alert banner')
    expect(banner.report.map((row) => row.reason)).toEqual(['unsupported prop "banner" (listed in the contract)'])
  })

  it('rewrites the other wave A1 elements the admin uses most', () => {
    const cases: Array<[string, string]> = [
      [`<a-tag color="blue" closable @close="x">A</a-tag>`, `<i-tag color="blue" closable @close="x">A</i-tag>`],
      [`<a-tooltip :title="hint" placement="bottom"><b>?</b></a-tooltip>`, `<i-tooltip :title="hint" placement="bottom"><b>?</b></i-tooltip>`],
      [`<a-popconfirm :title="t('x')" ok-text="Yes" cancel-text="No" ok-type="danger" :ok-button-props="{ danger: true }" @confirm="go"><a>Del</a></a-popconfirm>`, `<i-popconfirm :title="t('x')" ok-text="Yes" cancel-text="No" ok-type="danger" :ok-button-props="{ danger: true }" @confirm="go"><a>Del</a></i-popconfirm>`],
      [`<a-skeleton active :paragraph="{ rows: 6 }" />`, `<i-skeleton active :paragraph="{ rows: 6 }" />`],
      [`<a-spin :spinning="loading"><div /></a-spin>`, `<i-spin :spinning="loading"><div /></i-spin>`],
      // The one message of a-empty is the title of i-empty; as a description it would sit under the default title.
      [`<a-empty :description="t('none')" />`, `<i-empty :title="t('none')" />`],
      [`<a-segmented v-model:value="tab" :options="tabs" size="small" @change="load" />`, `<i-segmented v-model="tab" :options="tabs" size="small" @change="load" />`],
      [`<a-badge :count="n" :overflow-count="99" show-zero :number-style="s" />`, `<i-badge-count :count="n" :overflow-count="99" show-zero :number-style="s" />`],
      [`<a-divider orientation="left">More</a-divider>`, `<i-divider orientation="left">More</i-divider>`],
      [`<a-result status="404" title="Not found" sub-title="Gone"><template #extra><b /></template></a-result>`, `<i-result status="404" title="Not found" sub-title="Gone"><template #extra><b /></template></i-result>`],
      [`<a-progress :percent="p" size="small" :show-info="false" status="active" />`, `<i-progress :percent="p" size="small" :show-info="false" status="active" />`],
      [`<a-statistic :title="t('total')" :value="n" :precision="2" :value-style="st" />`, `<i-statistic :title="t('total')" :value="n" :precision="2" :value-style="st" />`],
    ]
    for (const [before, after] of cases) {
      const { code, report } = run(`  ${before}`)
      expect(report, before).toEqual([])
      expect(code, before).toContain(after)
    }
  })

  it('rewrites the input family: v-model, sizes on the control scale, password and search as types', () => {
    const cases: Array<[string, string]> = [
      [`<a-input v-model:value="form.name" :placeholder="t('name')" :maxlength="120" allow-clear show-count size="small" @change="touch" @press-enter="save" />`, `<i-input v-model="form.name" :placeholder="t('name')" :maxlength="120" allow-clear show-count size="xs" @change="touch" @press-enter="save" />`],
      [`<a-input v-model:value="q" size="large"><template #prefix><b /></template><template #addonAfter>.vn</template></a-input>`, `<i-input v-model="q" size="lg"><template #prefix><b /></template><template #addonAfter>.vn</template></i-input>`],
      // ant-design's middle is the 32px default: base.
      [`<a-input :value="x" size="middle" autocomplete="off" inputmode="numeric" />`, `<i-input :modelValue="x" size="base" autocomplete="off" inputmode="numeric" />`],
      [`<a-input :value="x" :size="dense ? 'small' : 'middle'" />`, `<i-input :modelValue="x" :size="dense ? 'xs' : 'base'" />`],
      [`<a-input-password v-model:value="form.password" autocomplete="new-password" />`, `<i-input type="password" v-model="form.password" autocomplete="new-password" />`],
      [`<a-input-search v-model:value="keyword" allow-clear :placeholder="t('search')" @search="load" />`, `<i-input type="search" v-model="keyword" allow-clear :placeholder="t('search')" @search="load" />`],
      [`<a-textarea v-model:value="form.note" :rows="4" :auto-size="{ minRows: 2, maxRows: 6 }" show-count :maxlength="500" />`, `<i-textarea v-model="form.note" :rows="4" :auto-size="{ minRows: 2, maxRows: 6 }" show-count :maxlength="500" />`],
      [`<a-input-number v-model:value="form.price" :min="0" :max="999" :step="0.5" :precision="2" :formatter="money" :parser="digits" addon-after="đ" size="small" @change="total" />`, `<i-input-number v-model="form.price" :min="0" :max="999" :step="0.5" :precision="2" :formatter="money" :parser="digits" addon-after="đ" size="xs" @change="total" />`],
    ]
    for (const [before, after] of cases) {
      const { code, report } = run(`  ${before}`)
      expect(report, before).toEqual([])
      expect(code, before).toContain(after)
    }
    // A size the codemod cannot read is left for a person, and so is a search input with its own button.
    expect(run(`  <a-input :value="x" :size="size" />`).report.map((row) => row.reason)).toEqual([`bound "size": its value cannot be checked against the contract's value table`])
    expect(run(`  <a-input-search v-model:value="q" enter-button />`).report.map((row) => row.reason)).toEqual(['unsupported prop "enterButton" (listed in the contract)'])
    // A type the page already sets is not added again.
    expect(run(`  <a-input-password v-model:value="p" visibility-toggle />`).code).toContain('<i-input type="password" v-model="p" visibility-toggle />')
  })

  it('moves Modal with its one-button dialogs, and keeps it for anything else', () => {
    const moved = rewriteSource(`import { Modal } from 'ant-design-vue'\nModal.warning({})\nModal.error({})\n`, 'a.js', rules)
    expect(moved.code).toBe(`import { Modal } from '@ispa-tech/element-vue'\nModal.warning({})\nModal.error({})\n`)
    const kept = rewriteSource(`import { Modal } from 'ant-design-vue'\nModal.destroyAll()\n`, 'a.js', rules)
    expect(kept.code).toContain(`from 'ant-design-vue'`)
    expect(kept.report.map((row) => row.reason)).toEqual(['Modal is used beyond Modal.confirm (Modal.destroyAll); the import stays'])
  })

  it('moves the imperative APIs', () => {
    const { code } = rewriteSource(`import { message, notification, Modal, Form } from 'ant-design-vue'\nModal.confirm({})\n`, 'a.js', rules)
    expect(code).toBe(`import { Form } from 'ant-design-vue'\nimport { message, notification, Modal } from '@ispa-tech/element-vue'\nModal.confirm({})\n`)
  })
})
