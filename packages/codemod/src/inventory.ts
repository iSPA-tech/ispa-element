import { antdTag, camelize, elements, hasDefaultContent, isUniversalAttribute, parseVue, slotDirective, slotTemplates } from './sfc.ts'

/** How one antd tag is used: how often, and which attributes, events and slots, each with its count. */
export type TagUsage = { count: number; files: number; attributes: Record<string, number>; events: Record<string, number>; slots: Record<string, number> }
export type Inventory = Record<string, TagUsage>

const bump = (counts: Record<string, number>, key: string) => {
  counts[key] = (counts[key] ?? 0) + 1
}
const sortKeys = <T>(record: Record<string, T>): Record<string, T> => Object.fromEntries(Object.entries(record).sort(([a], [b]) => a.localeCompare(b)))

/**
 * The antd elements of one `.vue` file. Names are camelCase; `v-model:x` counts as attribute `x`, an object
 * `v-bind` as `v-bind`, and content without a slot template as slot `default`. Attributes every element takes
 * (class, style, key, ref, data-*, aria-*) are not counted. `only` limits the result to those antd tags.
 */
export function inventorySource(source: string, file: string, only?: string[]): Inventory {
  const inventory: Inventory = {}
  if (!file.endsWith('.vue')) return inventory
  const parsed = parseVue(source, file)

  for (const element of elements(parsed.template)) {
    const tag = antdTag(element.tag)
    if (!tag || (only && !only.includes(tag))) continue
    const usage = (inventory[tag] ??= { count: 0, files: 1, attributes: {}, events: {}, slots: {} })
    usage.count++

    for (const prop of element.props) {
      if (prop.type === 6) {
        if (!isUniversalAttribute(prop.name)) bump(usage.attributes, camelize(prop.name))
      } else if (prop.name === 'bind' || prop.name === 'model') {
        if (!prop.arg) bump(usage.attributes, prop.name === 'bind' ? 'v-bind' : 'v-model')
        else if (!prop.arg.isStatic) bump(usage.attributes, '[dynamic]')
        else if (!isUniversalAttribute(prop.arg.content)) bump(usage.attributes, camelize(prop.arg.content))
      } else if (prop.name === 'on') {
        const raw = prop.arg?.isStatic ? prop.arg.content : prop.arg ? '[dynamic]' : 'v-on'
        bump(usage.events, raw.startsWith('update:') ? `update:${camelize(raw.slice(7))}` : camelize(raw))
      }
    }
    const own = slotDirective(element)
    if (own) bump(usage.slots, own.arg?.content ?? 'default')
    else if (hasDefaultContent(element)) bump(usage.slots, 'default')
    for (const template of slotTemplates(element)) {
      const arg = slotDirective(template)!.arg
      bump(usage.slots, arg ? (arg.isStatic ? arg.content : '[dynamic]') : 'default')
    }
  }
  return inventory
}

/** Add up the inventories of many files. Keys are sorted, so the output is stable. */
export function mergeInventories(inventories: Inventory[]): Inventory {
  const total: Inventory = {}
  for (const inventory of inventories) {
    for (const [tag, usage] of Object.entries(inventory)) {
      const sum = (total[tag] ??= { count: 0, files: 0, attributes: {}, events: {}, slots: {} })
      sum.count += usage.count
      sum.files += usage.files
      for (const kind of ['attributes', 'events', 'slots'] as const) for (const [name, n] of Object.entries(usage[kind])) sum[kind][name] = (sum[kind][name] ?? 0) + n
    }
  }
  for (const usage of Object.values(total)) for (const kind of ['attributes', 'events', 'slots'] as const) usage[kind] = sortKeys(usage[kind])
  return sortKeys(total)
}
