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
    // The button inside is rewritten too, with its size on the control scale.
    expect(code).toContain(`<template #action><i-button size="xs">Retry</i-button></template>\n  </i-alert>`)
    // The ant-design slots: message is the heading, description the body.
    expect(run(`  <a-alert type="info"><template #message>Heading</template><template #description>Body</template></a-alert>`).code).toContain(
      `<i-alert variant="info"><template #title>Heading</template><template #default>Body</template></i-alert>`,
    )
    // A banner alert has no twin: left as it is and reported.
    const banner = run(`  <a-alert banner message="Maintenance tonight" />`)
    expect(banner.code).toContain('<a-alert banner')
    expect(banner.report.map((row) => row.reason)).toEqual(['unsupported prop "banner" (listed in the mappings)'])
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
    expect(run(`  <a-input-search v-model:value="q" enter-button />`).report.map((row) => row.reason)).toEqual(['unsupported prop "enterButton" (listed in the mappings)'])
    // A type the page already sets is not added again.
    expect(run(`  <a-input-password v-model:value="p" visibility-toggle />`).code).toContain('<i-input type="password" v-model="p" visibility-toggle />')
  })

  it('rewrites a-button type danger', () => {
    const cases: Array<[string, string]> = [
      // No size is ant-design's middle, 32px: written as base, because i-button's own default is sm.
      [`<a-button type="primary" danger :loading="saving" html-type="submit" @click="remove">Delete</a-button>`, `<i-button size="base" variant="primary" danger :loading="saving" native-type="submit" @click="remove">Delete</i-button>`],
      [`<a-button danger size="small" @click="remove">Delete</a-button>`, `<i-button danger size="xs" @click="remove">Delete</i-button>`],
      [`<a-button type="link" size="small" :disabled="busy">Open</a-button>`, `<i-button variant="link" size="xs" :disabled="busy">Open</i-button>`],
      // ant-design's text button keeps its own look: the text variant, not the muted ghost.
      [`<a-button type="text" size="large" block>More</a-button>`, `<i-button variant="text" size="lg" block>More</i-button>`],
      // A type ant-design does not know renders as its default button there, so it becomes default here.
      [`<a-button type="button" size="small">Old</a-button>`, `<i-button variant="default" size="xs">Old</i-button>`],
      [`<a-button :type="on ? 'primary' : 'ghost'" size="small">On</a-button>`, `<i-button :variant="on ? 'primary' : 'default'" size="xs">On</i-button>`],
      [`<a-button type="dashed" ghost :icon="h(PlusOutlined)" title="Add">Add</a-button>`, `<i-button size="base" variant="dashed" ghost :icon="h(PlusOutlined)" title="Add">Add</i-button>`],
      [`<a-button :type="row.on ? 'primary' : 'default'" size="small"><template #icon><b /></template>On</a-button>`, `<i-button :variant="row.on ? 'primary' : 'default'" size="xs"><template #icon><b /></template>On</i-button>`],
      [`<a-button href="https://ispa.io" target="_blank" rel="noopener" form="f">Site</a-button>`, `<i-button size="base" href="https://ispa.io" target="_blank" rel="noopener" form="f">Site</i-button>`],
    ]
    for (const [before, after] of cases) {
      const { code, report } = run(`  ${before}`)
      expect(report, before).toEqual([])
      expect(code, before).toContain(after)
    }
    // Regression: a literal that is compared, or passed to a call, is data of the page. Only the values of the
    // expression go through the table; here 'pending', '100%' and 'activate' must survive.
    const data: Array<[string, string]> = [
      [`<a-button :type="approval.status === 'pending' ? 'primary' : 'default'">Open</a-button>`, `<i-button size="base" :variant="approval.status === 'pending' ? 'primary' : 'default'">Open</i-button>`],
      [`<a-button size="small" :type="previewWidth === '100%' ? 'primary' : 'default'">Full</a-button>`, `<i-button size="xs" :variant="previewWidth === '100%' ? 'primary' : 'default'">Full</i-button>`],
      [`<a-button :type="action(row) === 'activate' || action(row) === 'reactivate' ? 'primary' : 'default'">Go</a-button>`, `<i-button size="base" :variant="action(row) === 'activate' || action(row) === 'reactivate' ? 'primary' : 'default'">Go</i-button>`],
      [`<a-button :type="isOn('text') ? 'text' : 'ghost'">T</a-button>`, `<i-button size="base" :variant="isOn('text') ? 'text' : 'default'">T</i-button>`],
      [`<a-button :size="mode === 'small' ? 'small' : (dense || 'middle')">S</a-button>`, `<i-button :size="mode === 'small' ? 'xs' : (dense || 'base')">S</i-button>`],
    ]
    for (const [before, after] of data) expect(run(`  ${before}`).code, before).toContain(after)
    // A literal that is only compared gives no value to check: left for a person.
    expect(run(`  <a-button :type="kinds[status === 'pending' ? 0 : 1]">K</a-button>`).report.map((row) => row.reason)).toEqual([`bound "type": its value cannot be checked against the contract's value table`])
    // A size held in a variable cannot be read: the button is left for a person.
    expect(run(`  <a-button :size="ctl">Save</a-button>`).report.map((row) => row.reason)).toEqual([`bound "size": its value cannot be checked against the contract's value table`])
  })

  it('rewrites checkboxes and radios, with the group size on the control scale', () => {
    const cases: Array<[string, string]> = [
      [`<a-checkbox v-model:checked="form.agree" :disabled="busy" @change="touch">Agree</a-checkbox>`, `<i-checkbox v-model="form.agree" :disabled="busy" @change="touch">Agree</i-checkbox>`],
      [`<a-checkbox :checked="all" :indeterminate="some" @change="toggleAll" />`, `<i-checkbox :modelValue="all" :indeterminate="some" @change="toggleAll" />`],
      [`<a-checkbox-group v-model:value="form.days" :options="days" />`, `<i-checkbox-group v-model="form.days" :options="days" />`],
      [`<a-radio-group v-model:value="form.mode" button-style="solid" size="small" @change="load"><a-radio-button value="a">A</a-radio-button><a-radio value="b" :disabled="x">B</a-radio></a-radio-group>`, `<i-radio-group v-model="form.mode" button-style="solid" size="xs" @change="load"><i-radio-button value="a">A</i-radio-button><i-radio value="b" :disabled="x">B</i-radio></i-radio-group>`],
    ]
    for (const [before, after] of cases) {
      const { code, report } = run(`  ${before}`)
      expect(report, before).toEqual([])
      expect(code, before).toContain(after)
    }
  })

  it('rewrites a-select with its options, and a-auto-complete', () => {
    const cases: Array<[string, string]> = [
      [`<a-select v-model:value="form.status" :options="statuses" :placeholder="t('status')" allow-clear show-search option-filter-prop="label" size="small" @change="load" />`, `<i-select v-model="form.status" :options="statuses" :placeholder="t('status')" allow-clear show-search option-filter-prop="label" size="xs" @change="load" />`],
      [`<a-select v-model:value="form.tags" mode="tags" :token-separators="[',']" :filter-option="false" :loading="busy" :not-found-content="null" @search="find" @dropdown-visible-change="opened" />`, `<i-select v-model="form.tags" mode="tags" :token-separators="[',']" :filter-option="false" :loading="busy" :not-found-content="null" @search="find" @dropdown-visible-change="opened" />`],
      [`<a-select v-model:value="form.city"><a-select-opt-group label="North"><a-select-option v-for="c in cities" :key="c.id" :value="c.id" :disabled="c.off">{{ c.name }}</a-select-option></a-select-opt-group></a-select>`, `<i-select v-model="form.city"><i-select-opt-group label="North"><i-select-option v-for="c in cities" :key="c.id" :value="c.id" :disabled="c.off">{{ c.name }}</i-select-option></i-select-opt-group></i-select>`],
      [`<a-select :value="x" :options="o"><template #option="{ label }">{{ label }}</template><template #notFoundContent><b /></template></a-select>`, `<i-select :modelValue="x" :options="o"><template #option="{ label }">{{ label }}</template><template #notFoundContent><b /></template></i-select>`],
      [`<a-auto-complete v-model:value="form.name" :options="names" allow-clear :placeholder="t('name')" />`, `<i-auto-complete v-model="form.name" :options="names" allow-clear :placeholder="t('name')" />`],
    ]
    for (const [before, after] of cases) {
      const { code, report } = run(`  ${before}`)
      expect(report, before).toEqual([])
      expect(code, before).toContain(after)
    }
    // A select that draws its own dropdown has no twin: it is left for a person.
    expect(run(`  <a-select :value="x"><template #dropdownRender><b /></template></a-select>`).report.map((row) => row.reason)).toEqual(['unsupported slot "dropdownRender" (listed in the mappings)'])
  })

  it('moves Modal with its one-button dialogs, and keeps it for anything else', () => {
    const moved = rewriteSource(`import { Modal } from 'ant-design-vue'\nModal.warning({})\nModal.error({})\n`, 'a.js', rules)
    expect(moved.code).toBe(`import { Modal } from '@ispa-tech/element-vue'\nModal.warning({})\nModal.error({})\n`)
    const kept = rewriteSource(`import { Modal } from 'ant-design-vue'\nModal.destroyAll()\n`, 'a.js', rules)
    expect(kept.code).toContain(`from 'ant-design-vue'`)
    expect(kept.report.map((row) => row.reason)).toEqual(['Modal is used beyond Modal.confirm (Modal.destroyAll); the import stays'])
  })

  it('moves the imperative APIs', () => {
    const { code } = rewriteSource(`import { message, notification, Modal, Table } from 'ant-design-vue'\nModal.confirm({})\n`, 'a.js', rules)
    expect(code).toBe(`import { Table } from 'ant-design-vue'\nimport { message, notification, Modal } from '@ispa-tech/element-vue'\nModal.confirm({})\n`)
  })

  it('moves Form when the page only calls Form.useForm', () => {
    const moved = rewriteSource(`import { Form } from 'ant-design-vue'\nconst useForm = Form.useForm\n`, 'a.js', rules)
    expect(moved.code).toBe(`import { Form } from '@ispa-tech/element-vue'\nconst useForm = Form.useForm\n`)
    const kept = rewriteSource(`import { Form } from 'ant-design-vue'\nForm.useInjectFormItemContext()\n`, 'a.js', rules)
    expect(kept.code).toContain(`from 'ant-design-vue'`)
  })
})
