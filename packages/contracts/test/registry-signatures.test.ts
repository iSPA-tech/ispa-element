import Ajv from 'ajv'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { listContracts } from '../src/index.ts'
import { COMPONENT_GROUPS } from '../src/registry-groups.ts'
import { REGISTRY_COMPONENTS } from '../src/registry.ts'
import { registryFiles } from '../src/registry-files.ts'

const root = path.resolve(import.meta.dirname, '../../..')
const files = registryFiles()
const json = (name: string) => JSON.parse(files[name]!)
const signature = (name: string) => json(`${name}.json`).signatures
const ADAPTERS = ['vue', 'react', 'svelte', 'html', 'astro', 'blade']
const details = Object.keys(files).filter((name) => name.includes('/')).map((name) => [name, json(name)] as const)

describe('the signatures of a registry entry', () => {
  it('gives the declared type, the default and the comment of a prop', () => {
    expect(signature('vue/select').props.size).toEqual({ type: 'string', default: "'base'" })
    expect(signature('vue/date-picker').props.disabledDate).toEqual({ type: '((current: any) => boolean) | null', default: 'null' })
    expect(signature('vue/date-picker').props.presets).toEqual({ type: 'Preset[]', default: '[]' })
    expect(signature('react/segmented').props.value).toEqual({ type: 'string | number | null', default: 'null', doc: "Compared as text; `onChange` gives the option's own value." })
    expect(signature('svelte/segmented').props.disabled).toEqual({ type: 'boolean' })
    expect(signature('blade/segmented').props.size).toEqual({ default: "'base'" })
  })

  it('writes out the types of the library that a signature names', () => {
    expect(signature('vue/date-picker').types.Preset).toBe('{ label: string; value: unknown; }')
    expect(signature('vue/date-picker').types.Picker).toMatch(/"quarter"|'quarter'/)
    expect(signature('react/segmented').types.ISegmentedOption).toBe('{ label: ReactNode; value: string | number; disabled?: boolean; }')
    expect(signature('react/segmented').types.ReactNode).toBeUndefined()
  })

  it('reads the other way to type a list in Vue, and the name of a type with its parameters', () => {
    expect(signature('vue/toc').props.items.type).toMatch(/\[\]$/)
    expect(signature('svelte/table').types['RowKey<T>']).toContain('record: T')
  })

  it('prints a computed union in one order, whatever file the checker reads first', () => {
    expect(signature('vue/table').types.Screen).toBe('"lg" | "md" | "sm" | "xl" | "xs" | "xxl"')
  })

  it('gives the text of a `@deprecated` tag', () => {
    expect(signature('vue/switch').props.iconOn.deprecated).toEqual(expect.any(String))
    expect(signature('vue/switch').props.showIcon.deprecated).toBeUndefined()
  })

  it('says which props are required', () => {
    expect(signature('astro/pagination').props.href.required).toBe(true)
    expect(signature('react/segmented').props.options.required).toBeUndefined()
  })

  it('gives the signature of an event, or the arguments at the places that raise it', () => {
    expect(signature('vue/otp-input').events.complete).toEqual({ type: '(value: string) => void' })
    expect(signature('vue/menu-item').events.click).toEqual({ type: '(payload: MenuClick) => void' })
    expect(signature('vue/date-picker').events.openChange).toEqual({ calls: ['(next: boolean)'] })
    expect(signature('react/segmented').events.onChange).toEqual({ type: '(value: string | number) => void' })
    expect(signature('svelte/segmented').events.onchange).toEqual({ type: '(value: string | number) => void' })
    expect(signature('html/copy-button').events['ispa:copy'].calls[0]).toContain('new CustomEvent')
  })

  it('reads a component that is written with defineComponent', () => {
    const tabs = json('vue/tabs.json')
    expect(tabs.api.props).toContain('modelValue')
    expect(tabs.api.events).toEqual(['change', 'update:modelValue'])
    expect(tabs.signatures.props.interval).toEqual({ type: 'number', default: '6000', doc: 'Milliseconds each tab stays chosen under autoplay.' })
  })

  it('names what a slot hands over', () => {
    expect(signature('vue/calendar').slots.day.props).toEqual(['date', 'events', 'in-month', 'is-today'])
    expect(signature('svelte/button').slots.children.type).toContain('Snippet')
  })

  it('lists what a component exposes, and the element a ref gives', () => {
    expect(Object.keys(signature('vue/select').exposed)).toEqual(['blur', 'close', 'focus', 'input', 'open'])
    expect(signature('react/button').exposed).toEqual({ ref: 'Ref<HTMLButtonElement>' })
    expect(signature('html/copy-button').not_read).not.toContain('exposed')
    expect(signature('blade/select').not_read).toContain('exposed')
  })

  it('pairs a value with the event or the default that goes with it', () => {
    expect(signature('vue/select').models).toEqual([{ prop: 'modelValue', bind: 'v-model', event: 'update:modelValue' }])
    expect(signature('vue/tree').models).toContainEqual({ prop: 'expandedKeys', bind: 'v-model:expandedKeys', event: 'update:expandedKeys' })
    expect(signature('svelte/segmented').models).toEqual([{ prop: 'value', bind: 'bind:value' }])
    expect(signature('react/select').models).toEqual([{ prop: 'value', uncontrolled: 'defaultValue' }])
    expect(signature('blade/segmented').models).toEqual([{ bind: 'x-model' }])
  })

  it('quotes the messages the source prints or throws', () => {
    const [message] = signature('vue/segmented').messages
    expect(message).toMatchObject({ kind: 'warn' })
    expect(readFileSync(path.join(root, message.file), 'utf8')).toContain(message.text)
    expect(signature('blade/announcement-pill').messages).toEqual([expect.objectContaining({ kind: 'throw', text: 'announcement-pill needs href' })])
  })

  it('names the components and the packages that the source imports', () => {
    expect(signature('vue/table').uses.components).toContain('pagination')
    expect(signature('vue/table').uses.imports).toContain('@ispa-tech/element-core')
    expect(signature('blade/table').uses.components).toContain('pagination')
  })

  it('does not claim what belongs to another component, is private, or is left out of the type', () => {
    expect(json('react/radio.json').api.props).not.toContain('options')
    expect(json('react/radio-group.json').api.props).toContain('options')
    // `Omit<…, 'children'>`: the file says "children" of something else.
    expect(json('react/steps.json').api.slots).not.toContain('children')
    // The panels are in `items`; only the native attributes have `children`.
    expect(json('react/tabs.json').api.slots).toEqual([])
    expect(json('react/card.json').api.slots).toContain('children')
    expect(signature('react/card').slots.children.type).toBe('ReactNode')
    expect(Object.keys(signature('html/select').exposed)).toEqual(['refresh'])
    for (const [file, { signatures }] of details) expect(JSON.stringify(signatures ?? {}), file).not.toContain('@internal')
  })

  it('finds the default slot of a render function and of a view, under its own name', () => {
    for (const name of ['tabs', 'collapse', 'descriptions']) expect(json(`vue/${name}.json`).api, name).toMatchObject({ slots: ['default'], missing: { slots: [] } })
    expect(json('blade/checkbox.json').api.slots).toEqual(['default'])
  })

  it('names a prop that is only spelled another way', () => {
    expect(signature('react/input').renamed).toEqual({ maxlength: 'maxLength', readonly: 'readOnly' })
    expect(json('react/modal.json').api.missing.props).toContain('modelValue')
    expect(signature('react/modal').renamed).toBeUndefined()
  })

  it('has a type for every name, or says that it was not read', () => {
    const open: string[] = []
    for (const [file, { status, api, signatures }] of details) {
      if (status === 'missing') continue
      const unread = new Set<string>(signatures.not_read)
      for (const prop of api.props) {
        const has = signatures.props?.[prop] ?? signatures.slots?.[prop]
        if (!has?.type && !unread.has(`props.${prop}`) && !unread.has('props.type')) open.push(`${file} prop ${prop}`)
      }
      for (const event of api.events) if (!signatures.events?.[event]?.type && !signatures.events?.[event]?.calls && !unread.has(`events.${event}`)) open.push(`${file} event ${event}`)
      for (const slot of api.slots) if (!signatures.slots?.[slot] && !unread.has(`slots.${slot}`)) open.push(`${file} slot ${slot}`)
      for (const kind of ['props', 'events', 'slots'] as const)
        for (const name of Object.keys(signatures[kind] ?? {})) expect([...api.props, ...api.events, ...api.slots], `${file} ${kind} ${name}`).toContain(name)
    }
    expect(open).toEqual([])
  })
})

describe('the rest of an entry', () => {
  it('is described by its schema', () => {
    const schema = JSON.parse(readFileSync(path.join(root, 'packages/contracts/registry-entry.schema.json'), 'utf8'))
    const validate = new Ajv({ allErrors: true, strict: true, allowUnionTypes: true }).compile(schema)
    for (const [file, detail] of details) expect(validate(detail), `${file}: ${JSON.stringify(validate.errors)}`).toBe(true)
  })

  it('does not call a component unverified because its comment says "slots none"', () => {
    expect(json('blade/segmented.json')).toMatchObject({ status: 'available', api: { slots: [], notes: [] } })
    expect(json('blade/stat-strip.json')).toMatchObject({ status: 'available', api: { props: ['cols'] } })
    // A view with no @props line declares no prop.
    expect(json('blade/box.json')).toMatchObject({ status: 'available', api: { props: [], slots: ['default'] } })
  })

  it('reads a props type that comes from another .astro file', () => {
    expect(json('astro/date-picker.json').status).toBe('available')
    expect(json('astro/date-picker.json').api.props).toEqual(expect.arrayContaining(['picker', 'showTime', 'size']))
  })

  it('points at the parts of the contract, which the package holds', () => {
    const { contract } = json('vue/date-picker.json')
    expect(contract).toMatchObject({ status: 'beta', aria: { role: 'combobox' }, published: 'components/date-picker.md' })
    expect(contract.sections).toEqual(expect.arrayContaining(['Value', 'Draft, commit and cancel']))
    expect(existsSync(path.join(root, 'packages/contracts', contract.published))).toBe(true)
  })

  it('points at the pages that the browser gate runs, by adapter', () => {
    expect(json('react/steps.json').gate_examples).toEqual(['apps/docs/src/react/steps/basic.tsx'])
    for (const [file, detail] of details) for (const page of detail.gate_examples ?? []) expect(existsSync(path.join(root, page)), `${file}: ${page}`).toBe(true)
  })

  it('quotes the whole of what a component needs, over more than one line', () => {
    expect(json('react/date-picker.json').dependencies.map((one: { needs: string }) => one.needs).join()).toContain('tokens.css')
  })

  it('names the components that depend on it', () => {
    expect(json('vue/form.json').used_by).toContain('form-item')
  })
})

describe('the catalog', () => {
  const catalog = json('catalog.json')

  it('is a small list of every component, by group', () => {
    expect(Object.values(catalog.groups as Record<string, Record<string, unknown>>).flatMap((one) => Object.keys(one))).toEqual(REGISTRY_COMPONENTS)
    // An agent reads this first: about 100 bytes a component beside the summary.
    expect(files['catalog.json']!.length).toBeLessThan(26_000)
  })

  it('says where each component is, as the detail files do', () => {
    for (const components of Object.values(catalog.groups as Record<string, Record<string, { in: string }>>))
      for (const [name, { in: places }] of Object.entries(components)) expect(places.split(' ').filter(Boolean), name).toEqual(ADAPTERS.filter((adapter) => json(`${adapter}/${name}.json`).status !== 'missing'))
  })

  it('puts each component in one group, and only components that have a contract', () => {
    const named = Object.values(COMPONENT_GROUPS).flat()
    expect(new Set(named).size).toBe(named.length)
    const contracts = listContracts().map((contract) => contract.id)
    expect(named.filter((name) => !contracts.includes(name))).toEqual([])
  })
})
