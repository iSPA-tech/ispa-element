import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

/** What the codemod reads for one component: its contract id and its `replaces` block. */
export type ReplaceSource = {
  id: string
  replaces?: ReplaceBlock
  /** More antd tags that become the same component (`a-input-password` on `input`). */
  also_replaces?: ReplaceBlock[]
}
export type ReplaceBlock = {
  antd: string
  props?: Record<string, string>
  events?: Record<string, string>
  slots?: Record<string, string>
  unsupported?: string[]
  values?: Record<string, Record<string, string>>
  adds?: Record<string, string>
}

/** How one antd element becomes an element component. Names are camelCase. */
export type TagRule = {
  /** The antd tag in kebab-case, for example `a-tag`. */
  antd: string
  /** The contract id; the new tag is `i-<id>`. */
  id: string
  props: Record<string, string>
  events: Record<string, string>
  slots: Record<string, string>
  unsupported: Set<string>
  /** Values that change, by antd prop name: `{ size: { small: 'xs' } }`. */
  values: Record<string, Record<string, string>>
  /** Attributes (element names) the new element gets when the page did not set them: `{ type: 'password' }`. */
  adds: Record<string, string>
}

/** An imperative antd API that `@ispa-tech/element-vue` exports with the same signature. */
export type ApiRule = {
  /** As written in the contract: `message`, `Modal.confirm`. */
  antd: string
  /** The imported name: `message`, `Modal`. */
  name: string
  /** The only member the element export has, when the contract names one (`confirm`); null for the whole API. */
  member: string | null
}

export type Rules = { tags: Map<string, TagRule>; apis: ApiRule[] }

/**
 * Build the rewrite rules from mappings. A `replaces.antd` that starts with `a-` is an element; anything else
 * is an imperative API imported from `ant-design-vue` (`message`, `notification`, `Modal.confirm`).
 */
export function createRules(sources: ReplaceSource[]): Rules {
  const rules: Rules = { tags: new Map(), apis: [] }
  for (const source of sources) for (const replaces of [source.replaces, ...(source.also_replaces ?? [])]) {
    if (!replaces) continue
    if (replaces.antd.startsWith('a-')) {
      rules.tags.set(replaces.antd, {
        antd: replaces.antd,
        id: source.id,
        props: replaces.props ?? {},
        events: replaces.events ?? {},
        slots: replaces.slots ?? {},
        unsupported: new Set(replaces.unsupported ?? []),
        values: replaces.values ?? {},
        adds: replaces.adds ?? {},
      })
    } else {
      const [name, member] = replaces.antd.split('.')
      rules.apis.push({ antd: replaces.antd, name: name!, member: member ?? null })
    }
  }
  return rules
}

/** The mappings file next to the package root. Read at runtime so the same path works from src/ and from dist/. */
export const DEFAULT_MAPPINGS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../mappings.json')

/** Rules from `mappings.json` of this package, or from another mappings file: `{ "<contract id>": { replaces, also_replaces } }`. */
export function loadRules(file: string = DEFAULT_MAPPINGS): Rules {
  const mappings = JSON.parse(readFileSync(file, 'utf8')) as Record<string, Omit<ReplaceSource, 'id'>>
  return createRules(Object.entries(mappings).map(([id, mapping]) => ({ id, ...mapping })))
}
