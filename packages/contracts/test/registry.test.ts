import Ajv from 'ajv'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { buildRegistry, REGISTRY_COMPONENTS } from '../src/registry.ts'

const schema = JSON.parse(readFileSync(new URL('../registry.schema.json', import.meta.url), 'utf8'))
const registry = buildRegistry()
const entry = (name: string) => registry.components.find((component) => component.name === name)!

describe('the component registry', () => {
  it('holds the eight components and matches its schema', () => {
    const validate = new Ajv({ allErrors: true, strict: true, allowUnionTypes: true }).compile(schema)
    expect(validate(registry), JSON.stringify(validate.errors)).toBe(true)
    expect(registry.components.map((component) => component.name)).toEqual(REGISTRY_COMPONENTS)
  })

  it('keeps the dialog component and the imperative Modal apart', () => {
    expect(entry('modal').exports.vue).toEqual([
      { name: 'IModal', kind: 'component' },
      { name: 'Modal', kind: 'function' },
    ])
  })

  it('gives null where an adapter has no such component', () => {
    expect(entry('form').availability.react).toBeNull()
    expect(entry('form').availability.vue).toEqual({ export: 'IForm', file: 'packages/vue/src/components/i-form.vue' })
  })

  it('names the custom element that wraps the plain HTML markup', () => {
    expect(entry('modal').availability.html).toEqual({ tag: 'ispa-dialog', class: 'ispa-modal', file: 'packages/html/demo/modal.html' })
  })

  it('lists the deprecated button variant', () => {
    expect(entry('button').deprecated).toEqual([{ prop: 'variant', value: 'danger', replacement: 'danger', since: '2026.12.17' }])
  })

  it('is the same on every run', () => {
    expect(JSON.stringify(buildRegistry())).toBe(JSON.stringify(registry))
  })
})
