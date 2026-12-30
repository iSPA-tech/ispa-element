// lookup.json: from a name, a state or a role to the component. A name is here because a source states it: an export, a tag, a class, a function
// of a script, or the antd name in the table of the codemod. No synonym is made up.
import { loadContract } from './index.ts'
import type { RegistryEntry } from './registry.ts'
import { read } from './workspace.ts'

type Entry = { component: string; is: string; in?: string }
type Replaced = Record<string, { replaces?: { antd: string }; also_replaces?: { antd: string }[] }>

export function lookupOf(components: RegistryEntry[]) {
  const found = new Map<string, Map<string, Set<string>>>()
  const add = (name: string, component: string, is: string, adapter?: string) => {
    const uses = found.get(name) ?? new Map<string, Set<string>>()
    const key = `${component}|${is}`
    uses.set(key, uses.get(key) ?? new Set())
    if (adapter) uses.get(key)!.add(adapter)
    found.set(name, uses)
  }
  const replaced = JSON.parse(read('packages/codemod/mappings.json')) as Replaced
  const states = new Map<string, string[]>()
  const roles = new Map<string, string[]>()
  const keyboard: string[] = []
  const bindings = new Map<string, string[]>()
  const push = (map: Map<string, string[]>, key: string, name: string) => map.set(key, [...(map.get(key) ?? []), name])

  for (const { name, availability, exports, signatures, adapters } of components) {
    for (const [adapter, place] of Object.entries(availability)) {
      if (place && 'export' in place) add(place.export, name, 'export', adapter)
      else if (place) {
        if (place.tag) add(place.tag, name, 'tag', adapter)
        if ('class' in place && place.class) add(place.class, name, 'class', adapter)
      }
      const signature = signatures[adapter as keyof typeof signatures]
      for (const one of Object.keys(signature?.functions ?? {})) add(one, name, 'function', adapter)
      if (signature?.models?.length) push(bindings, adapter, name)
    }
    for (const [adapter, list] of Object.entries(exports)) {
      for (const one of list) {
        if (one.kind !== 'component') add(one.name, name, one.kind, adapter)
        for (const member of one.members ?? []) add(`${one.name}.${member}`, name, 'function', adapter)
      }
    }
    // A component of a script alone, such as `$ispaConfirm`: there is no view, and the reason names what there is.
    if (!adapters.blade.available) for (const one of adapters.blade.reason.match(/the Alpine plugin has (.+)$/)?.[1]?.split(', ') ?? []) add(one, name, 'function', 'blade')
    for (const old of [replaced[name]?.replaces, ...(replaced[name]?.also_replaces ?? [])]) if (old) add(old.antd, name, 'replaced by it (antd)')
    const contract = loadContract(name)
    for (const state of contract.states) push(states, state, name)
    // Some contracts write more than one role, with a remark in brackets.
    for (const role of new Set((contract.aria.role ?? '').replace(/\([^)]*\)/g, '').split(',').map((one) => one.trim()))) if (role && role !== 'none') push(roles, role, name)
    if (contract.keyboard.length) keyboard.push(name)
  }
  const sorted = <T>(map: Map<string, T>) => Object.fromEntries([...map].sort(([a], [b]) => (a < b ? -1 : 1)))
  return {
    schema: 1,
    // By name, group or adapter: catalog.json. A detail is `<adapter>/<component>.json`.
    names: Object.fromEntries(
      Object.entries(sorted(found)).map(([name, uses]) => [
        name,
        [...uses].map(([key, where]): Entry => {
          const [component, is] = key.split('|') as [string, string]
          return { component, is, ...(where.size && { in: [...where].join(' ') }) }
        }).sort((a, b) => (a.component < b.component ? -1 : a.component > b.component ? 1 : 0)),
      ]),
    ),
    // What the contract says of a component. It is written for all adapters and proven for none here: see the detail of the adapter.
    contract: { states: sorted(states), roles: sorted(roles), keyboard },
    // The components whose value or state can be bound in this adapter, from `signatures.models`.
    two_way: Object.fromEntries(bindings),
  }
}
