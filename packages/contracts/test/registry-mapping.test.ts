// The mapping is written by hand, so each cell is looked up again: the names in what the generator read, the quotes in the files.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { Ajv } from 'ajv'
import { describe, expect, it } from 'vitest'
import { cellProblems, loadMapping, mappedRows, type Cell, type EntryFacts, type Row } from '../src/mapping.ts'
import { registryFiles } from '../src/registry-files.ts'

const here = path.resolve(import.meta.dirname, '..')
const root = path.resolve(here, '../..')
const stored = readdirSync(path.join(here, 'mappings')).map((file) => path.basename(file, '.json')).sort()
const files = registryFiles()
const json = (name: string) => JSON.parse(files[`${name}.json`]!)
const ADAPTERS = ['vue', 'react', 'svelte', 'html', 'astro', 'blade'] as const
const factsOf = (name: string): EntryFacts => {
  const one = json(name)
  return { api: one.api, signature: one.signatures, source: one.source.file, example: one.example, contract: one.contract }
}
const row = (component: string, concept: string) => loadMapping(component)!.rows.find((one) => one.concept === concept)!

describe('the mapping between the adapters', () => {
  it('is there for the components that were asked for, and fits its schema', () => {
    expect(stored).toEqual([
      'action-bar', 'alert', 'auto-complete', 'avatar', 'back-to-top', 'badge', 'breadcrumb', 'button', 'card', 'checkbox', 'checkbox-group', 'chip-group',
      'collapse', 'date-picker', 'descriptions', 'drawer', 'dropdown', 'empty', 'form', 'form-item', 'input', 'input-number', 'menu', 'menu-item', 'modal',
      'pagination', 'popconfirm', 'popover', 'progress', 'radio', 'radio-group', 'range-picker', 'rate', 'result', 'segmented', 'select', 'skeleton', 'slider',
      'spin', 'stat-strip', 'stat-tile', 'steps', 'switch', 'table', 'tabs', 'tag', 'textarea', 'time-picker', 'time-range-picker', 'timeline', 'tooltip', 'tree',
      'upload',
    ])
    const valid = new Ajv({ allErrors: true, strict: false }).compile(JSON.parse(readFileSync(path.join(here, 'mapping.schema.json'), 'utf8')))
    for (const component of stored) {
      const mapping = loadMapping(component)!
      expect(valid(mapping), JSON.stringify(valid.errors)).toBe(true)
      expect(mapping.component).toBe(component)
      expect(new Set(mapping.rows.map((one) => one.concept)).size, component).toBe(mapping.rows.length)
    }
  })

  it('is in each detail of an adapter that has the component, and says so where none was written', () => {
    for (const component of stored)
      for (const adapter of ADAPTERS) {
        const one = json(`${adapter}/${component}`)
        if (one.status === 'missing') {
          expect(one.mapping).toBeUndefined()
          for (const mapped of loadMapping(component)!.rows) expect(mapped.adapters[adapter], `${component}/${adapter}`).toBeUndefined()
          continue
        }
        expect(one.mapping, `${adapter}/${component}`).toHaveLength(loadMapping(component)!.rows.length)
        expect(one.states.mapping.state).toBe('partial')
        for (const cell of one.mapping) for (const quote of cell.evidence ?? []) if (quote.file) expect(existsSync(path.join(root, quote.file)), quote.file).toBe(true)
      }
    expect(json('react/divider').mapping).toBeUndefined()
    expect(json('react/divider').states.mapping).toMatchObject({ state: 'unknown' })
  })

  it('tells the differences that a person would get wrong', () => {
    const cell = (name: string, concept: string) => json(name).mapping.find((one: { concept: string }) => one.concept === concept)
    expect(cell('svelte/modal', 'OK was pressed')).toMatchObject({ status: 'different', name: 'onok', note: expect.stringContaining('closes by itself') })
    expect(cell('react/date-picker', 'The chosen date')).toMatchObject({ status: 'different', name: 'value', evidence: expect.arrayContaining([{ type: 'Date | null' }]) })
    expect(cell('react/pagination', 'The page after a new size').status).toBe('different')
    expect(cell('blade/popconfirm', 'OK was pressed').note).toContain('detail.wait')
    expect(cell('vue/button', 'The finished state changed')).toMatchObject({ status: 'equivalent', name: 'update:done' })
  })

  it('tells them for the overlays, the lists and the fields too', () => {
    const cell = (name: string, concept: string) => json(name).mapping.find((one: { concept: string }) => one.concept === concept)
    // A name that the browser has as well.
    expect(cell('react/tree', 'A node was chosen')).toMatchObject({ status: 'renamed', name: 'onSelect', note: expect.stringContaining('native') })
    expect(cell('blade/menu', 'An item was pressed')).toMatchObject({ status: 'different', name: 'menu-click' })
    // What the event hands over.
    expect(cell('svelte/tree', 'A node was chosen').status).toBe('partial')
    expect(cell('react/radio-group', 'Another radio was chosen').note).toContain('no `target.value`')
    expect(cell('html/tabs', 'Another tab was chosen').note).toContain('not a key')
    // Who keeps the state, and under which name it is bound.
    expect(cell('svelte/alert', 'Shown or not')).toMatchObject({ status: 'renamed', name_kind: 'binding', name: 'open' })
    expect(cell('svelte/tooltip', 'Open or not, from the page')).toMatchObject({ status: 'partial', name_kind: 'prop' })
    // Seconds or milliseconds, a slot or a list, a part that is not there.
    expect(cell('html/tooltip', 'The wait before it opens')).toMatchObject({ status: 'different', name: 'delay' })
    expect(cell('react/tabs', 'The panels')).toMatchObject({ status: 'different', name: 'items' })
    expect(cell('react/tabs', 'The next tab is chosen by itself').status).toBe('unsupported')
    expect(cell('react/table', 'One row at a time').status).toBe('unsupported')
  })

  it('tells them for what shows a state, a figure or a choice', () => {
    const cell = (name: string, concept: string) => json(name).mapping.find((one: { concept: string }) => one.concept === concept)
    // The same name, and another behaviour when it is left out.
    expect(cell('react/popover', 'What opens it')).toMatchObject({ status: 'partial', name: 'trigger', note: expect.stringContaining('Left out, the pointer opens it') })
    expect(cell('svelte/popover', 'The side')).toMatchObject({ status: 'partial', note: expect.stringContaining('Left out') })
    expect(cell('svelte/slider', 'The number').note).toContain('the browser starts in the middle')
    expect(cell('blade/descriptions', 'Columns in a row').status).toBe('partial')
    // Who takes the element away.
    expect(cell('react/badge', 'The remove button was pressed; the page takes the badge away').status).toBe('renamed')
    for (const [adapter, status] of [['svelte', 'partial'], ['html', 'different'], ['astro', 'different'], ['blade', 'equivalent']])
      expect(cell(`${adapter}/badge`, 'The remove button was pressed; the page takes the badge away').status, adapter).toBe(status)
    // The same prop with other values, and what is not there.
    expect(cell('react/empty', 'The picture')).toMatchObject({ status: 'different', name: 'icon' })
    expect(cell('react/collapse', 'The open panels').note).toContain('A list of keys, also with `accordion`')
    expect(cell('react/skeleton', 'Skeleton or content').status).toBe('unsupported')
    expect(cell('astro/rate', 'The same score again clears it').status).toBe('unsupported')
    // A key of a tree is a number or a text in Vue and React, and a text elsewhere.
    expect(cell('react/tree', 'The nodes').note).toContain('a number or a text')
    for (const adapter of ['svelte', 'html', 'astro', 'blade']) expect(cell(`${adapter}/tree`, 'The nodes').note, adapter).toContain('a text')
  })

  it('calls no prop equivalent that starts from another value', () => {
    // Nothing, an empty text and false are the same start; a value that code works out is not compared.
    const start = (value: unknown) => (['undefined', 'null', 'false', "''", '[]', '{}'].includes(String(value).replaceAll('"', "'")) ? 'nothing' : String(value).replaceAll('"', "'"))
    const literal = (value: unknown) => value !== undefined && /^(?:'[^']*'|-?[\d.]+|true|nothing)$/.test(start(value))
    const wrong: string[] = []
    for (const component of stored)
      for (const mapped of loadMapping(component)!.rows)
        for (const [adapter, one] of Object.entries(mapped.adapters)) {
          if (one.status !== 'equivalent' || mapped.kind !== 'prop' || one.kind !== 'prop' || !mapped.contract) continue
          const [here, there] = [json(`${adapter}/${component}`).signatures?.props?.[one.name as string]?.default, json(`vue/${component}`).signatures?.props?.[mapped.contract]?.default]
          if (literal(here) && literal(there) && start(here) !== start(there)) wrong.push(`${component}.${mapped.contract} ${adapter}: ${here}, in Vue ${there}`)
        }
    expect(wrong).toEqual([])
  })

  it('stops where a name or a quote is gone', () => {
    const facts = factsOf('react/button')
    const wrong = (concept: string, cell: Cell, one: Row = row('button', concept)) => cellProblems(one, cell, 'button', 'react', facts)
    const own = row('button', 'The native type of the button').adapters.react!
    expect(wrong('The native type of the button', own)).toEqual([])
    const without = { ...facts, api: { ...facts.api, props: [] }, signature: { ...facts.signature, props: {} } } as EntryFacts
    expect(cellProblems(row('button', 'The native type of the button'), own, 'button', 'react', without)).toEqual(['the adapter has no prop "type"'])
    expect(wrong('The native type of the button', { ...own, evidence: ['source: no such line'] })[0]).toContain('does not say')
    expect(wrong('The native type of the button', { ...own, evidence: undefined })[0]).toContain('needs a quote')
    expect(wrong('The native type of the button', { ...own, status: 'equivalent' })).toContain('another name is not "equivalent"')
    expect(wrong('The glow', { status: 'unsupported', evidence: ['absent: loading'] })[0]).toContain('has "loading"')
    expect(wrong('Busy', { status: 'unsupported', evidence: ['absent: glow'] })).toContain('the adapter has "loading"')
    expect(wrong('Busy', { status: 'unknown', name: 'loading' })).toContain('an unknown cell names and quotes nothing')
    const mapping = { component: 'button', rows: [{ concept: 'Nothing', kind: 'prop' as const, contract: 'nothing', adapters: {} }] }
    expect(() => mappedRows(mapping, 'react', facts)).toThrow('the contract has no prop "nothing"')
    expect(() => mappedRows({ component: 'button', rows: [{ ...row('button', 'Busy'), adapters: {} }] }, 'react', facts)).toThrow('there is no cell')
  })
})
