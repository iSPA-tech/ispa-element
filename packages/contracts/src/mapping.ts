// The one part of a registry entry that is written by hand: how a concept of the contract is said in each adapter (mappings/<component>.json).
// Nothing is derived from a name that looks alike. A cell names what the adapter has and quotes the lines that show it; each quote and each
// name is looked up again whenever the registry is written, so a cell that is no longer true stops the build. What is not shown is `unknown`.
import { existsSync } from 'node:fs'
import type { Adapter, AdapterApi } from './adapters.ts'
import type { Contract } from './index.ts'
import type { Signature } from './signatures.ts'
import { abs, read } from './workspace.ts'

export type Status = 'equivalent' | 'renamed' | 'partial' | 'different' | 'unsupported' | 'unknown'
/** `attribute` is one of a native element: no list of the registry holds it, so a quote must name it. `native` is a callback that the framework alone declares. */
export type NameKind = 'prop' | 'event' | 'slot' | 'binding' | 'native' | 'browser_event' | 'attribute'
/** `evidence`: "<place>: <text>". Places: `source`, `usage` (the header of the source), `readme`, `contract`, `example`, a path, `type` (the generated type of the name) and `absent` (a word that the source does not have). */
export type Cell = { status: Status; kind?: NameKind; name?: string | string[]; evidence?: string[]; note?: string }
export type Row = { concept: string; kind: 'prop' | 'event' | 'slot' | 'behaviour'; contract: string | null; adapters: Partial<Record<Adapter, Cell>> }
export type Mapping = { component: string; rows: Row[] }
/** What the generator read of one entry. */
export type EntryFacts = { api: AdapterApi; signature: Signature | null; source: string | null; example: { file: string; code: string } | null; contract: Contract['api'] }
export type MappedRow = Omit<Row, 'adapters'> & Omit<Cell, 'evidence' | 'kind'> & { name_kind?: NameKind; evidence?: Record<string, string>[] }

const flat = (text: string) => text.replace(/\s+/g, ' ')
const same = (name: string) => name.replaceAll('-', '').toLowerCase()
const listOf = (name?: string | string[]) => (name === undefined ? [] : Array.isArray(name) ? name : [name])

/** A quote as the detail shows it, or the reason why it is not true. */
function quote(line: string, component: string, adapter: Adapter, names: string[], facts: EntryFacts): Record<string, string> | string {
  const [, place, text] = line.match(/^(\S+?): ([\s\S]+)$/) ?? []
  if (!place || !text) return `"${line}" is not "<place>: <text>"`
  if (place === 'type') {
    const types = names.map((name) => facts.signature?.props?.[name]?.type ?? '')
    return types.some((type) => flat(type).includes(text)) ? { type: text } : `the type of ${names.join(', ')} has no "${text}"`
  }
  if (place === 'absent') {
    if (!facts.source) return 'there is no source to look in'
    return new RegExp(`\\b${text}\\b`).test(read(facts.source)) ? `${facts.source} has "${text}"` : { file: facts.source, absent: text }
  }
  const file = { source: facts.source, usage: facts.source, readme: `packages/${adapter}/README.md`, contract: `packages/contracts/components/${component}.md`, example: facts.example?.file }[place] ?? (place.includes('/') ? place : null)
  if (!file || !existsSync(abs(file))) return `there is no ${place} to quote`
  return flat(read(file)).includes(flat(text)) ? { file, text } : `${file} does not say "${text}"`
}

const has = (kind: NameKind, name: string, { api, signature }: EntryFacts): boolean => {
  if (!api.available) return false
  const lists: Record<Exclude<NameKind, 'attribute'>, string[]> = {
    prop: [...api.props, ...Object.keys(signature?.props ?? {})], event: api.events, slot: api.slots, binding: api.bindable,
    native: api.native_handlers ?? [], browser_event: [...(api.unknown?.events ?? []), ...api.events],
  }
  return kind === 'attribute' || lists[kind].includes(name)
}

/** What is wrong with a cell; empty when each name exists and each quote is there. */
export function cellProblems(row: Row, cell: Cell, component: string, adapter: Adapter, facts: EntryFacts): string[] {
  const names = listOf(cell.name)
  const out = (cell.evidence ?? []).map((line) => quote(line, component, adapter, names, facts)).filter((one) => typeof one === 'string')
  if (cell.status === 'unknown') return names.length || cell.evidence?.length ? [...out, 'an unknown cell names and quotes nothing'] : out
  if (!cell.evidence?.length) out.push(`"${cell.status}" needs a quote`)
  if (cell.status === 'unsupported') {
    if (names.length) out.push('an unsupported cell names nothing')
    // The generated list of missing names is no proof here: it says which spellings are not there, not that the concept is not.
    if (row.contract && row.kind !== 'behaviour' && has(row.kind, row.contract, facts)) out.push(`the adapter has "${row.contract}"`)
    return out
  }
  if (!names.length && row.kind !== 'behaviour') out.push('a name is needed')
  for (const name of names) {
    if (!has(cell.kind ?? 'prop', name, facts)) out.push(`the adapter has no ${cell.kind} "${name}"`)
    if (cell.kind === 'attribute' && !cell.evidence?.some((line) => line.includes(name))) out.push(`no quote names "${name}"`)
  }
  if (cell.status === 'equivalent' && row.contract && !names.some((name) => same(name) === same(row.contract!))) out.push('another name is not "equivalent"')
  if (cell.status === 'renamed' && names.some((name) => same(name) === same(row.contract ?? ''))) out.push('the same name is not "renamed"')
  return out
}

export const mappingFile = (component: string) => `packages/contracts/mappings/${component}.json`
export const loadMapping = (component: string): Mapping | null => (existsSync(abs(mappingFile(component))) ? (JSON.parse(read(mappingFile(component))) as Mapping) : null)

/** The rows of the mapping for one adapter, or null where none was written. Throws where a cell is not true. */
export function mappedRows(mapping: Mapping | null, adapter: Adapter, facts: EntryFacts): MappedRow[] | null {
  if (!mapping || !facts.api.available) return null
  const { component } = mapping
  return mapping.rows.map((row) => {
    const at = `${mappingFile(component)}: ${row.concept} (${adapter})`
    const known: Record<Row['kind'], string[] | null> = { prop: Object.keys(facts.contract.props), event: facts.contract.events, slot: facts.contract.slots, behaviour: null }
    if (row.contract && !known[row.kind]?.includes(row.contract)) throw new Error(`${at}: the contract has no ${row.kind} "${row.contract}"`)
    // The names of the contract are those of Vue, so its own cell is written only where the contract has no name.
    const own = row.adapters[adapter] ?? (adapter === 'vue' && row.contract && row.kind !== 'behaviour' ? ({ status: 'equivalent', kind: row.kind, name: row.contract, evidence: [`contract: ${row.contract}`] } as Cell) : null)
    if (!own) throw new Error(`${at}: there is no cell`)
    const wrong = cellProblems(row, own, component, adapter, facts)
    if (wrong.length) throw new Error(`${at}: ${wrong.join('; ')}`)
    const { evidence, kind, ...rest } = own
    return {
      concept: row.concept, contract: row.contract, ...rest, kind: row.kind, ...(kind && { name_kind: kind }),
      ...(evidence && { evidence: evidence.map((line) => quote(line, component, adapter, listOf(own.name), facts) as Record<string, string>) }),
    }
  })
}
