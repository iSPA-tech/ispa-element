// How far each group of an entry can be trusted. "The generator could read it" is `extracted`. `verified` needs scripts/registry-verify.mjs,
// which compares with the packed packages and with events that ran, and stores what fits in registry-verified.json with a hash of the facts:
// when a fact changes, its group is `extracted` again until the check has run.
import { createHash } from 'node:crypto'
import { existsSync } from 'node:fs'
import type { Adapter, AdapterApi } from './adapters.ts'
import type { MappedRow } from './mapping.ts'
import type { Signature } from './signatures.ts'
import { abs, read } from './workspace.ts'

export type State = { state: 'verified' | 'extracted' | 'partial' | 'unknown' | 'unsupported' | 'not_applicable'; by?: string; reason?: string }
type Group = 'props' | 'events' | 'slots' | 'methods' | 'models' | 'import' | 'comparison' | 'mapping' | 'example'
type Facts = { api: Extract<AdapterApi, { available: true }>; signature: Signature; import: (string | null)[]; mapping: MappedRow[] | null; tested: boolean; tag: boolean; checks: Record<string, Check> }

/** What the independent check found the same in the facts behind the names: `by` says how, `left` which names could not be compared. */
export type Check = { by: string; left?: string[] }

const VERIFIED = 'packages/contracts/registry-verified.json'
const stored = (part: 'entries' | 'checks' = 'entries'): Record<string, Record<string, string>> => (existsSync(abs(VERIFIED)) ? (JSON.parse(read(VERIFIED))[part] ?? {}) : {})
const hash = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex').slice(0, 8)

const pick = <T extends object>(record: Record<string, T> | undefined, key: string) =>
  Object.entries(record ?? {}).flatMap(([name, one]) => ((one as Record<string, unknown>)[key] === undefined ? [] : [[name, (one as Record<string, unknown>)[key]]]))

/** The checks of scripts/verify/signature-checks.mjs that still stand: one whose facts have changed since is left out. */
export function checksOf(adapter: Adapter, name: string, { api, signature: s, styles }: { api: Facts['api']; signature: Signature; styles: string | null }): Record<string, Check> {
  const types = s.types ?? {}
  const facts: Record<string, unknown> = {
    props: api.props, prop_types: [pick(s.props, 'type'), types], required: pick(s.props, 'required'), defaults: pick(s.props, 'default'), deprecated: pick(s.props, 'deprecated'), models: s.models ?? [],
    event_signatures: [pick(s.events, 'type'), pick(s.events, 'calls'), types], slot_signatures: [pick(s.slots, 'type'), pick(s.slots, 'props'), pick(s.slots, 'spread'), types],
    exposed: [s.exposed ?? {}, types], importable: s.importable ?? {}, stylesheet: styles,
  }
  return Object.fromEntries(
    Object.entries(stored('checks')[`${adapter}/${name}`] ?? {}).flatMap(([check, line]) => {
      const [by, of, ...names] = line.split(':')
      // The name of an event can have a colon itself.
      const left = names.join(':')
      return of === hash(facts[check]) ? [[check, { by: by!, ...(left && { left: left.split(',') }) }]] : []
    }),
  )
}

export function statesOf(adapter: Adapter, name: string, { api, signature, import: lines, mapping, tested, tag, checks }: Facts): Record<Group, State> {
  const unread = signature.not_read
  const some = (kind: string) => unread.filter((one) => one === kind || (one.startsWith(`${kind}.`) && one !== 'props.type'))
  const facts: Partial<Record<Group, unknown>> = { props: api.props, events: api.events, slots: api.slots, methods: Object.keys(signature.exposed ?? {}), import: lines }
  /** The best that is known: checked, read, or read in part. */
  const read = (group: Group, kind = group as string): State => {
    const [by, of] = (stored()[`${adapter}/${name}`]?.[group] ?? '').split(':')
    const left = some(kind)
    if (left.length) return { state: 'partial', reason: `not read: ${left.join(', ')}` }
    if (by && of === hash(facts[group])) return { state: 'verified', by }
    const check = checks[group]
    return check && !check.left ? { state: 'verified', by: check.by } : { state: 'extracted' }
  }
  const page = adapter === 'html' && !tag
  const dom = adapter === 'html' || adapter === 'astro' || adapter === 'blade'
  const native = api.unknown?.events ?? []
  const open = api.unknown?.slots ?? []

  let events = read('events')
  if (page && !api.events.length) events = { state: 'not_applicable', reason: 'no script raises an event for this markup; its own elements send those of the browser' }
  else if (native.length && events.state !== 'partial')
    // The scripts were read; what a native element inside sends was not.
    events = dom ? { ...events, reason: 'the events that the scripts raise; for those of the browser see `api.unknown`' } : { state: 'partial', reason: 'callbacks that the framework alone declares are in `api.native_handlers`, not in `events`' }

  return {
    props: page ? { state: 'not_applicable', reason: 'the markup of the sample is the interface' } : unread.includes('props.type') ? { ...read('props'), reason: 'the names; the source gives them no types' } : read('props'),
    events,
    slots: adapter === 'html' ? { state: 'not_applicable', reason: 'the content is your markup' }
      : open.length ? { state: 'partial', reason: `the source neither names nor rules out ${open.join(', ')}; see \`api.unknown\`` }
      : read('slots'),
    methods:
      adapter === 'blade' ? { state: 'unknown', reason: 'what the Alpine data of the view offers a page was not read' }
      : page || (adapter === 'astro' && !signature.exposed) ? { state: 'not_applicable', reason: 'there is no custom element with methods of its own' }
      : unread.includes('exposed') ? { state: 'unknown', reason: 'the component hands out an object that was not read' }
      : read('methods', 'exposed'),
    models: adapter === 'html' || adapter === 'astro' ? { state: 'not_applicable', reason: 'a native control holds the value' } : read('models'),
    import: read('import'),
    // `api.missing`: only spellings are compared, so an empty list says that every contract name is there, where it was compared.
    comparison:
      adapter === 'html' ? { state: 'partial', reason: 'only the events were compared; the contract props and slots are parts of the markup' }
      : api.unverified ? { state: 'partial', reason: 'not every name could be read, so a missing name may not be listed' }
      : { state: 'extracted', reason: 'by spelling alone' },
    mapping: mapping
      ? { state: 'partial', reason: `written by hand for ${mapping.length} concepts, ${mapping.filter((one) => one.status !== 'unknown').length} of them shown; the quotes are looked up, the reading of them is not` }
      : { state: 'unknown', reason: 'no mapping was written for this component' },
    example: tested ? { state: 'verified', by: 'tests' } : { state: 'unknown', reason: 'no example of this package is run by a test' },
  }
}
