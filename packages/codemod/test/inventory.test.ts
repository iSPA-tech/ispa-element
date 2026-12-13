import { describe, expect, it } from 'vitest'
import { inventorySource, mergeInventories } from '../src/index.ts'

const vue = (template: string) => `<template>\n${template}\n</template>\n`

describe('inventory', () => {
  it('inventory counts attributes per tag', () => {
    const a = inventorySource(
      vue(`  <a-tag color="blue" :closable="true" @close="x">A<template #icon>i</template></a-tag>\n  <ATag color="red" v-bind="rest" v-model:open="o" class="x" />\n  <a-switch v-model:checked="on" checked-value="y" @update:checked="z" />\n  <i-box />`),
      'a.vue',
    )
    const b = inventorySource(vue(`  <a-tag :color="c" @click="go">B</a-tag>`), 'b.vue')
    expect(mergeInventories([a, b])).toEqual({
      'a-switch': { count: 1, files: 1, attributes: { checked: 1, checkedValue: 1 }, events: { 'update:checked': 1 }, slots: {} },
      'a-tag': {
        count: 3,
        files: 2,
        attributes: { closable: 1, color: 3, open: 1, 'v-bind': 1 },
        events: { click: 1, close: 1 },
        slots: { default: 2, icon: 1 },
      },
    })
  })

  it('filters by tag and skips files without a template', () => {
    const one = inventorySource(vue(`  <a-tag>A</a-tag><a-switch />`), 'a.vue', ['a-switch'])
    expect(Object.keys(one)).toEqual(['a-switch'])
    expect(inventorySource(`export const x = 1\n`, 'x.js')).toEqual({})
  })
})
