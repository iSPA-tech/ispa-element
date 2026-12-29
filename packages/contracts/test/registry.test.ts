import Ajv from 'ajv'
import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { buildRegistry, REGISTRY_COMPONENTS } from '../src/registry.ts'

const schema = JSON.parse(readFileSync(new URL('../registry.schema.json', import.meta.url), 'utf8'))
const registry = buildRegistry()
const entry = (name: string) => registry.components.find((component) => component.name === name)!

describe('the component registry', () => {
  it('holds the components of the group list and matches its schema', () => {
    const validate = new Ajv({ allErrors: true, strict: true, allowUnionTypes: true }).compile(schema)
    expect(validate(registry), JSON.stringify(validate.errors)).toBe(true)
    expect(registry.components.map((component) => component.name)).toEqual(REGISTRY_COMPONENTS)
  })

  it('keeps the dialog component and the imperative Modal apart', () => {
    expect(entry('modal').exports.vue).toEqual([
      { name: 'IModal', kind: 'component' },
      { name: 'Modal', kind: 'object', members: ['confirm', 'info', 'success', 'warning', 'error'] },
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

  const api = (name: string, adapter: keyof (typeof registry.components)[number]['adapters']) => {
    const found = entry(name).adapters[adapter]
    if (!found.available) throw new Error(found.reason)
    return found
  }

  it("lists each adapter's own button names", () => {
    expect(api('button', 'vue').events).toEqual(['click', 'update:done'])
    expect(api('button', 'react').events).toEqual(['onClick'])
    // Svelte takes `onclick` among the native attributes: the component neither declares nor calls it.
    expect(api('button', 'svelte')).toMatchObject({ events: [], native_handlers: ['onclick'], unknown: { events: ['click'] } })
    expect(api('button', 'react').props).toContain('type')
    expect(api('button', 'react').props).not.toContain('nativeType')
    expect(api('button', 'react').slots).toEqual(['children', 'icon'])
    expect(api('button', 'react').missing.props).toContain('nativeType')
    expect(api('button', 'blade').events).toEqual(['ispa-button-done'])
  })

  it("lists each adapter's own input names", () => {
    expect(api('input', 'react').props).toEqual(expect.arrayContaining(['value', 'readOnly', 'maxLength']))
    expect(api('input', 'react').events).toEqual(expect.arrayContaining(['onChange', 'onPressEnter', 'onSearch']))
    expect(api('input', 'react').missing.props).toEqual(expect.arrayContaining(['modelValue', 'readonly', 'maxlength']))
    expect(api('input', 'svelte').events).toContain('onsearch')
    expect(api('input', 'svelte').bindable).toContain('value')
    expect(api('input', 'svelte').inherited).toContain('disabled')
    expect(api('input', 'astro').slots).toContain('addon-before')
  })

  it("lists each adapter's own modal names", () => {
    expect(api('modal', 'react').props).toContain('open')
    expect(api('modal', 'react').events).toEqual(expect.arrayContaining(['onOk', 'onCancel', 'onClose']))
    expect(api('modal', 'react').missing.events).toContain('update:modelValue')
    expect(api('modal', 'svelte').events).toEqual(expect.arrayContaining(['onok', 'oncancel']))
    expect(api('modal', 'svelte').bindable).toEqual(['open'])
    // The script is shared with the drawer, which asks with `ispa-close`.
    expect(api('modal', 'blade').events).toEqual(['ispa-after-close', 'ispa-cancel', 'ispa-ok'])
    expect(api('drawer', 'blade').events).toEqual(['ispa-after-close', 'ispa-close'])
  })

  it('says that React has no form', () => {
    expect(entry('form').adapters.react).toEqual({ available: false, reason: 'packages/react/src/index.ts exports no IForm' })
  })

  it('gives Modal and Form as objects with their members', () => {
    expect(entry('modal').exports.vue[1]).toEqual({ name: 'Modal', kind: 'object', members: ['confirm', 'info', 'success', 'warning', 'error'] })
    expect(entry('form').exports.vue[0]).toEqual({ name: 'Form', kind: 'object', members: ['useForm'] })
  })

  it('names only files that exist and exports that the index of the adapter has', () => {
    const root = new URL('../../../', import.meta.url)
    const indexes: Record<string, string> = { vue: 'packages/vue/src/components/index.ts', react: 'packages/react/src/index.ts', svelte: 'packages/svelte/src/index.ts', astro: 'packages/astro/src/index.ts' }
    const exported = (adapter: string, name: string) => new RegExp(`\\b(?:as )?${name}\\b`).test(readFileSync(new URL(indexes[adapter]!, root), 'utf8'))
    for (const component of registry.components)
      for (const [adapter, place] of Object.entries(component.availability as Record<string, { export?: string; file: string } | null>)) {
        if (!place) continue
        expect(existsSync(new URL(place.file, root)), `${component.name} ${adapter}: ${place.file}`).toBe(true)
        if (place.export) expect(exported(adapter, place.export), `${component.name} ${adapter}: ${place.export}`).toBe(true)
      }
  })

  it('is the same on every run', () => {
    expect(JSON.stringify(buildRegistry())).toBe(JSON.stringify(registry))
  })
})
