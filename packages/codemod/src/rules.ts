import { listContracts } from '@ispa-tech/element-contracts'

/** What the codemod reads from a contract: its id and its `replaces` block. */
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
 * Build the rewrite rules from contracts. A `replaces.antd` that starts with `a-` is an element; anything else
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

/** Rules from the contracts of `@ispa-tech/element-contracts`, or from another folder of contracts. */
export function loadRules(dir?: string): Rules {
  return createRules(listContracts(dir))
}
