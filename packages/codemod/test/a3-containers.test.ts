import { describe, expect, it } from 'vitest'
import { loadRules, rewriteSource } from '../src/index.ts'

// These run on the real contracts of the package, so a contract change that breaks a rewrite shows up here.
const rules = loadRules()
const vue = (template: string) => `<template>\n${template}\n</template>\n`
const run = (template: string) => rewriteSource(vue(template), 'page.vue', rules)

describe('rewrite the wave A3 containers', () => {
  it('rewrites a-tabs and a-tab-pane: v-model, key kept, size on the control scale', () => {
    const { code, report } = run(
      `  <a-tabs v-model:activeKey="tab" size="small" @change="load">\n    <a-tab-pane key="a" tab="Profile">A</a-tab-pane>\n    <a-tab-pane key="b" tab="Billing" disabled><template #tab>Billing</template>B</a-tab-pane>\n  </a-tabs>`,
    )
    expect(report).toEqual([])
    expect(code).toContain(`<i-tabs v-model="tab" size="xs" @change="load">`)
    expect(code).toContain(`<i-tab-panel key="a" tab="Profile">A</i-tab-panel>`)
    expect(code).toContain(`<i-tab-panel key="b" tab="Billing" disabled><template #tab>Billing</template>B</i-tab-panel>`)
    expect(code).toContain(`</i-tabs>`)
  })

  it('maps the tabs size values, in a bound expression too', () => {
    expect(run(`  <a-tabs size="middle" />`).code).toContain(`<i-tabs size="base" />`)
    expect(run(`  <a-tabs size="large" />`).code).toContain(`<i-tabs size="lg" />`)
    expect(run(`  <a-tabs :size="compact ? 'small' : 'middle'" />`).code).toContain(`<i-tabs :size="compact ? 'xs' : 'base'" />`)
  })

  it('reports the tabs attributes that have no twin', () => {
    const { code, report } = run(`  <a-tabs v-model:activeKey="tab" tab-bar-gutter="8"><a-tab-pane key="a" tab="A" /></a-tabs>`)
    expect(code).toContain('<a-tabs')
    expect(report.map((row) => row.reason)).toEqual(['unsupported prop "tabBarGutter" (listed in the contract)'])
  })

  it('rewrites a-card with its title, extra, size and slots', () => {
    const { code, report } = run(`  <a-card :title="t('x')" size="small" :bordered="false" :loading="busy" @click="open">\n    <template #extra><a>More</a></template>\n    Body\n  </a-card>`)
    expect(report).toEqual([])
    expect(code).toContain(`<i-card :title="t('x')" size="small" :bordered="false" :loading="busy" @click="open">`)
    expect(code).toContain(`</i-card>`)
    expect(run(`  <a-card><template #title>T</template>x</a-card>`).code).toContain(`<i-card><template #title>T</template>x</i-card>`)
    // bodyStyle has no twin.
    const style = run(`  <a-card :body-style="{ padding: 0 }">x</a-card>`)
    expect(style.code).toContain('<a-card')
    expect(style.report.map((row) => row.reason)).toEqual(['unsupported prop "bodyStyle" (listed in the contract)'])
  })

  it('rewrites a-collapse: v-model, and every size becomes base because antd draws none', () => {
    const { code, report } = run(
      `  <a-collapse v-model:activeKey="open" accordion :bordered="false" ghost size="small" @change="seen">\n    <a-collapse-panel key="a" header="Shipping"><template #extra><b /></template>x</a-collapse-panel>\n    <a-collapse-panel key="b"><template #header>Billing</template>y</a-collapse-panel>\n  </a-collapse>`,
    )
    expect(report).toEqual([])
    expect(code).toContain(`<i-collapse v-model="open" accordion :bordered="false" ghost size="base" @change="seen">`)
    expect(code).toContain(`<i-collapse-panel key="a" header="Shipping"><template #extra><b /></template>x</i-collapse-panel>`)
    expect(code).toContain(`<i-collapse-panel key="b"><template #header>Billing</template>y</i-collapse-panel>`)
    expect(run(`  <a-collapse size="large" />`).code).toContain(`<i-collapse size="base" />`)
    expect(run(`  <a-collapse :size="dense ? 'small' : 'middle'" />`).code).toContain(`<i-collapse :size="dense ? 'base' : 'base'" />`)
    // forceRender maps one to one.
    const forced = run(`  <a-collapse><a-collapse-panel key="a" force-render header="A" /></a-collapse>`)
    expect(forced.report).toEqual([])
    expect(forced.code).toContain('<i-collapse-panel key="a" force-render header="A" />')
  })

  it('rewrites a-descriptions and its items, and keeps a responsive column object', () => {
    const { code, report } = run(
      `  <a-descriptions bordered size="small" :column="{ xs: 1, md: 2 }">\n    <a-descriptions-item label="Name">Linh</a-descriptions-item>\n    <a-descriptions-item :label="t('city')" :span="2"><template #label>City</template>Hue</a-descriptions-item>\n  </a-descriptions>`,
    )
    expect(report).toEqual([])
    expect(code).toContain(`<i-descriptions bordered size="small" :column="{ xs: 1, md: 2 }">`)
    expect(code).toContain(`<i-descriptions-item label="Name">Linh</i-descriptions-item>`)
    expect(code).toContain(`<i-descriptions-item :label="t('city')" :span="2"><template #label>City</template>Hue</i-descriptions-item>`)
    expect(code).toContain(`</i-descriptions>`)
    // The vertical layout has no twin.
    const vertical = run(`  <a-descriptions layout="vertical"><a-descriptions-item label="A">a</a-descriptions-item></a-descriptions>`)
    expect(vertical.report.map((row) => row.reason)).toEqual(['unsupported prop "layout" (listed in the contract)'])
  })
})
