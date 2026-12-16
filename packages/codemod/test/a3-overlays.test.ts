import { describe, expect, it } from 'vitest'
import { loadRules, rewriteSource } from '../src/index.ts'

// These run on the real contracts of the package, so a contract change that breaks a rewrite shows up here.
const rules = loadRules()
const vue = (template: string) => `<template>\n${template}\n</template>\n`
const run = (template: string) => rewriteSource(vue(template), 'page.vue', rules)

describe('wave A3 overlays rewrite with the real contracts', () => {
  it('rewrites a-pagination, with the size value table', () => {
    const { code, report } = run(`  <a-pagination v-model:current="filters.page" v-model:page-size="filters.perPage" :total="meta.total || 0" show-less-items size="small" show-size-changer :page-size-options="['20', '50']" :show-total="label" @change="load" @show-size-change="load" />`)
    expect(report).toEqual([])
    expect(code).toContain(`<i-pagination v-model="filters.page" v-model:page-size="filters.perPage" :total="meta.total || 0" show-less-items size="xs" show-size-changer :page-size-options="['20', '50']" :show-total="label" @change="load" @show-size-change="load" />`)
  })

  it('maps the pagination size values, bound or not, and leaves other values alone', () => {
    expect(run(`  <a-pagination :current="p" :total="9" :size="compact ? 'small' : 'default'" />`).code).toContain(`:size="compact ? 'xs' : 'base'"`)
    expect(run(`  <a-pagination :current="p" :total="9" size="default" />`).code).toContain(`size="base"`)
    // A bound value that merely contains the word is not a value of the expression.
    expect(run(`  <a-pagination :current="p" :total="9" :size="sizes.small" />`).code).toContain(`:size="sizes.small"`)
  })

  it('rewrites dropdown, menu, menu items and popover', () => {
    const { code, report } = run(
      `  <a-dropdown v-model:open="open" :trigger="['click']" placement="bottomRight" :disabled="busy" @open-change="seen">\n    <a-button>More</a-button>\n    <template #overlay>\n      <a-menu :selectable="false" @click="({ key }) => run(key)">\n        <a-menu-item key="edit"><template #icon><b /></template>Edit</a-menu-item>\n        <a-menu-divider />\n        <a-menu-item key="rm" danger :disabled="locked">Delete</a-menu-item>\n      </a-menu>\n    </template>\n  </a-dropdown>`,
    )
    expect(report).toEqual([])
    expect(code).toContain(`<i-dropdown v-model="open" :trigger="['click']" placement="bottomRight" :disabled="busy" @open-change="seen">`)
    expect(code).toContain(`<i-menu :selectable="false" @click="({ key }) => run(key)">`)
    expect(code).toContain(`<i-menu-item key="rm" danger :disabled="locked">Delete</i-menu-item>`)
    expect(code).toContain(`<i-menu-divider />`)
    const pop = run(`  <a-popover v-model:open="o" trigger="click" placement="bottom" :title="t('x')"><template #content>Body</template><a-button>x</a-button></a-popover>`)
    expect(pop.report).toEqual([])
    expect(pop.code).toContain(`<i-popover v-model="o" trigger="click" placement="bottom" :title="t('x')">`)
  })

  it('reports the popover attributes that have no twin', () => {
    const { code, report } = run(`  <a-popover :z-index="9"><template #content>c</template><b /></a-popover>`)
    expect(code).toContain('<a-popover')
    expect(report.map((row) => row.reason)).toEqual(['unsupported prop "zIndex" (listed in the mappings)'])
  })

  it('maps the popover overlay class and styles', () => {
    const { code, report } = run(`  <a-popover overlay-class-name="x" :overlay-style="{ width: '9px' }" :overlay-inner-style="{ padding: 0 }"><template #content>c</template><b /></a-popover>`)
    expect(report).toEqual([])
    expect(code).toContain(`<i-popover overlay-class-name="x" :overlay-style="{ width: '9px' }" :overlay-inner-style="{ padding: 0 }">`)
  })
})
