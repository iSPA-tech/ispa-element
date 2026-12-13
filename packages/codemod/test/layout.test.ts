import { describe, expect, it } from 'vitest'
import { rewriteSource } from '../src/index.ts'
import { RULES } from './rules.ts'

const vue = (template: string) => `<template>\n${template}\n</template>\n`
const run = (template: string, only?: string[]) => rewriteSource(vue(template), 'page.vue', RULES, { only })

describe('layout tags become Tailwind utilities', () => {
  it('space size and direction', () => {
    // antd's Space is inline-flex, centred on the cross axis when horizontal, 8px apart by default (size small).
    expect(run(`<a-space><b /><i /></a-space>`).code).toContain(`<div class="inline-flex items-center gap-2"><b /><i /></div>`)
    expect(run(`<a-space size="middle" class="mt-2"><b /></a-space>`).code).toContain(`<div class="inline-flex items-center gap-4 mt-2"><b /></div>`)
    expect(run(`<a-space size="large" direction="vertical"><b /></a-space>`).code).toContain(`<div class="inline-flex flex-col gap-6"><b /></div>`)
    expect(run(`<a-space :size="12" wrap align="start"><b /></a-space>`).code).toContain(`<div class="inline-flex items-start gap-[12px] flex-wrap"><b /></div>`)
    expect(run(`<a-space :size="[8, 16]"><b /></a-space>`).code).toContain(`<div class="inline-flex items-center gap-x-2 gap-y-4"><b /></div>`)
    // PascalCase and a self-closing tag.
    expect(run(`<ASpace />`).code).toContain(`<div class="inline-flex items-center gap-2" />`)
    expect(run(`<a-space><b /></a-space>`).rewritten).toBe(1)
  })

  it('row gutter array', () => {
    expect(run(`<a-row :gutter="[16, 24]"><b /></a-row>`).code).toContain(`<div class="grid grid-cols-24 gap-x-4 gap-y-6"><b /></div>`)
    expect(run(`<a-row :gutter="16" class="mb-4"><b /></a-row>`).code).toContain(`<div class="grid grid-cols-24 gap-x-4 mb-4"><b /></div>`)
    expect(run(`<a-row gutter="8" align="middle"><b /></a-row>`).code).toContain(`<div class="grid grid-cols-24 gap-x-2 items-center"><b /></div>`)
    expect(run(`<a-row><b /></a-row>`).code).toContain(`<div class="grid grid-cols-24"><b /></div>`)
    // A page's bound class stays beside the static one Vue merges it with.
    expect(run(`<a-row :class="x"><b /></a-row>`).code).toContain(`<div class="grid grid-cols-24" :class="x"><b /></div>`)
  })

  it('col responsive spans', () => {
    expect(run(`<a-col :span="12"><b /></a-col>`).code).toContain(`<div class="col-span-12"><b /></div>`)
    expect(run(`<a-col span="8" :offset="4"><b /></a-col>`).code).toContain(`<div class="col-span-8 col-start-5"><b /></div>`)
    // xs is the base; md is Tailwind's md (768px, as antd); sm, lg, xl and xxl keep antd's own breakpoints.
    expect(run(`<a-col :xs="24" :md="12" :xl="8"><b /></a-col>`).code).toContain(`<div class="col-span-24 md:col-span-12 min-[1200px]:col-span-8"><b /></div>`)
    expect(run(`<a-col :sm="12" :lg="6" :xxl="4"><b /></a-col>`).code).toContain(`<div class="col-span-24 min-[576px]:col-span-12 min-[992px]:col-span-6 min-[1600px]:col-span-4"><b /></div>`)
    // span 0 hides the column, as antd does.
    expect(run(`<a-col :span="0"><b /></a-col>`).code).toContain(`<div class="hidden"><b /></div>`)
  })

  it('reports dynamic gutter', () => {
    for (const template of [`<a-row :gutter="gap"><b /></a-row>`, `<a-row :gutter="{ xs: 8, md: 16 }"><b /></a-row>`, `<a-col :span="cols"><b /></a-col>`, `<a-col :md="{ span: 12, offset: 2 }"><b /></a-col>`]) {
      const { code, rewritten, report } = run(template)
      expect(code, template).toContain(template)
      expect(rewritten, template).toBe(0)
      expect(report[0]!.reason, template).toMatch(/dynamic|not a number/)
    }
    // An attribute the rewrite does not know is reported, and the element is left alone.
    const unknown = run(`<a-space split="|"><b /></a-space>`)
    expect(unknown.rewritten).toBe(0)
    expect(unknown.report[0]!.reason).toContain('"split"')
  })

  it('reports the antd layout shell for a hand rewrite', () => {
    const { code, report } = run(`<a-layout><a-layout-sider width="200"><b /></a-layout-sider><a-layout-content><i /></a-layout-content></a-layout>`)
    expect(code).toContain('<a-layout>')
    expect(report.map((row) => row.tag)).toEqual(['a-layout', 'a-layout-sider', 'a-layout-content'])
    expect(report[0]!.reason).toContain('by hand')
  })

  it('honours --only', () => {
    expect(run(`<a-space><a-row><b /></a-row></a-space>`, ['a-row']).code).toContain(`<a-space><div class="grid grid-cols-24"><b /></div></a-space>`)
  })
})
