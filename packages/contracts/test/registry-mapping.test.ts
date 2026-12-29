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
    expect(stored).toEqual(['button', 'checkbox', 'date-picker', 'drawer', 'form', 'form-item', 'input', 'modal', 'pagination', 'popconfirm', 'range-picker', 'select', 'switch', 'table'])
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
    expect(json('react/tag').mapping).toBeUndefined()
    expect(json('react/tag').states.mapping).toMatchObject({ state: 'unknown' })
  })

  it('tells the differences that a person would get wrong', () => {
    const cell = (name: string, concept: string) => json(name).mapping.find((one: { concept: string }) => one.concept === concept)
    expect(cell('svelte/modal', 'OK was pressed')).toMatchObject({ status: 'different', name: 'onok', note: expect.stringContaining('closes by itself') })
    expect(cell('react/date-picker', 'The chosen date')).toMatchObject({ status: 'different', name: 'value', evidence: expect.arrayContaining([{ type: 'Date | null' }]) })
    expect(cell('react/pagination', 'The page after a new size').status).toBe('different')
    expect(cell('blade/popconfirm', 'OK was pressed').note).toContain('detail.wait')
    expect(cell('vue/button', 'The finished state changed')).toMatchObject({ status: 'equivalent', name: 'update:done' })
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
