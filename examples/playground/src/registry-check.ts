/**
 * Compares the definitions with the component registry of the release, and says what is not in it. The tests here and those of the
 * documentation site use it, each with its own copy of the registry.
 */
import type { Absent, Definition, Framework, Spelling } from './definitions'

type Entry = any

const frameworks: Framework[] = ['vue', 'react', 'blade']
// These two are raised from code: their options are in the types, not among the props of a tag.
const raised = ['toast', 'confirm']

export function problems(definitions: readonly Definition[], entryOf: (framework: Framework, id: string) => Entry, contractOf: (id: string) => string): string[] {
  const found: string[] = []
  for (const definition of definitions) {
    const contract = contractOf(definition.id)
    const entries = Object.fromEntries(frameworks.map((framework) => [framework, entryOf(framework, definition.id)])) as Record<Framework, Entry>
    for (const framework of frameworks) {
      const entry = entries[framework]
      const at = `${definition.id} in ${framework}`
      const reasons = [entry.reason, ...Object.values<any>(entry.states ?? {}).map((state) => state.reason)]
      const note = definition.notes?.[framework]
      if (entry.status !== 'available' ? note?.status !== entry.status : note) found.push(`${at}: the registry says "${entry.status}", the definition "${note?.status ?? 'available'}"`)
      if (note && !reasons.includes(note.note)) found.push(`${at}: "${note.note}" is not in the registry`)

      for (const control of definition.controls) {
        const spelling: Spelling | Absent = control.in[framework]
        const where = `${at}, ${control.id}`
        const mapping = (entry.mapping ?? []).find((row: any) => row.contract === control.id)
        if (spelling.note && mapping?.note !== spelling.note) found.push(`${where}: the note is not the one of the registry (${mapping?.note})`)

        // What the types say, or the contract where the framework has no types.
        const text = entry.signatures ? JSON.stringify(entry.signatures) : contract
        if ('absent' in spelling) {
          const listed = entry.api ? entry.api.missing.props.includes(control.id) : !new RegExp(`Blade[\\s\\S]*options are[^.]*\`${control.id}\``).test(contract)
          if (!listed) found.push(`${where}: the registry does not list it as missing`)
          continue
        }
        if (raised.includes(definition.id)) {
          const names = control.id === 'message' ? control.values.map((value) => `${value}: `) : [spelling.name]
          for (const name of names) if (!text.includes(name)) found.push(`${where}: ${name} is not in the types`)
          if (control.id === 'type' || control.id === 'okType') {
            for (const value of control.values) if (!text.includes(`\`${value}\``) && !contract.includes(`\`${value}\``)) found.push(`${where}: no value ${value}`)
          }
          continue
        }
        if (![...entry.api.props, ...entry.api.inherited].includes(spelling.name)) found.push(`${where}: there is no prop ${spelling.name}`)

        const known: string[] | undefined = entry.contract.props?.[control.id]?.values ?? entries.vue.contract.props[control.id]?.values
        const undrawn: string[] = entry.unsupported_values?.[control.id] ?? []
        for (const value of control.values) {
          if (typeof value === 'boolean' || value === '' || typeof spelling.map?.[value] === 'boolean') continue
          if (!(known ? known.includes(value) : contract.includes(`\`${value}\``))) found.push(`${where}: the contract has no value ${value}`)
          const without = spelling.without?.includes(value) ?? false
          const said = undrawn.includes(value) || (/\b(no|without)\b/i.test(mapping?.note ?? '') && mapping.note.includes(`\`${value}\``))
          if (without !== said) found.push(`${where}: ${value} is ${said ? 'not ' : ''}supported according to the registry`)
        }
      }
    }

    if (raised.includes(definition.id)) continue
    for (const control of definition.controls) {
      const defaults = [
        entries.vue.contract.props[control.id]?.default,
        ...frameworks.map((framework) => entries[framework].signatures?.props?.[control.id]?.default?.replace(/^'(.*)'$/, '$1')),
      ].map(String)
      const first = control.values[0]
      const none = ['', 'undefined', 'null']
      // A mapped prop is one that is simply left out at first.
      const empty = first === '' || (first === false && frameworks.every((framework) => 'map' in control.in[framework]))
      if (!(empty ? defaults.every((value) => none.includes(value)) : defaults.includes(String(first)))) {
        found.push(`${definition.id}, ${control.id}: the default ${String(first)} is not that of the registry (${defaults.join(', ')})`)
      }
    }
  }
  return found
}
